#!/usr/bin/env python3
"""Monthly data updater. Never fabricates values; source failures retain old observations."""
from __future__ import annotations
import csv, io, json, logging, os, sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[1]
DATA_FILE = ROOT / 'data' / 'data.json'
PUBLIC_DATA_FILE = ROOT / 'public' / 'data' / 'data.json'
CONFIG_FILE = Path(__file__).with_name('sources.json')
LOG = logging.getLogger('equality-explorer-updater')
logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')


def fetch(url: str, timeout: int = 45) -> bytes:
    req = Request(url, headers={'User-Agent': 'EqualityExplorerDataUpdater/1.0 (open-data research project)'})
    with urlopen(req, timeout=timeout) as response:
        return response.read()


def valid_value(indicator: dict, value: float) -> bool:
    # The unadjusted gender pay gap is a signed percentage. Negative values are
    # valid when women's average gross hourly earnings exceed men's in the
    # selected country/year/sector. Do not apply the usual 0..100 range here.
    if indicator.get('id') == 'gender_pay_gap':
        return -100 <= value <= 100

    unit = indicator.get('unit', '').lower()
    if '%' in unit and not (0 <= value <= 100):
        return False
    if ('0–100' in unit or '0-100' in unit or 'pont' in unit) and not (0 <= value <= 100):
        return False
    return True


def upsert(observations: list, new_rows: list) -> list:
    by_key = {(x['geo'], x['indicator'], int(x['year']), x.get('definitionId', x['indicator'])): x for x in observations}
    for row in new_rows:
        key = (row['geo'], row['indicator'], int(row['year']), row.get('definitionId', row['indicator']))
        by_key[key] = row
    return sorted(by_key.values(), key=lambda x: (x['indicator'], x['geo'], int(x['year'])))


def world_bank_parliament(indicators: dict) -> list:
    indicator_id = 'women_parliament'
    if indicator_id not in indicators:
        return []
    url = 'https://api.worldbank.org/v2/country/all/indicator/SG.GEN.PARL.ZS?format=json&per_page=20000'
    payload = json.loads(fetch(url).decode('utf-8'))
    if not isinstance(payload, list) or len(payload) < 2 or not isinstance(payload[1], list):
        raise ValueError('Unexpected World Bank API response')
    rows = []
    for item in payload[1]:
        iso = (item.get('countryiso3code') or '').upper()
        val, year = item.get('value'), item.get('date')
        if not iso or len(iso) != 3 or val is None or not str(year).isdigit():
            continue
        value = float(val)
        if not valid_value(indicators[indicator_id], value):
            LOG.warning('Out-of-range value ignored: %s %s %s', iso, year, value)
            continue
        rows.append({'geo': iso, 'indicator': indicator_id, 'year': int(year), 'value': value,
                     'unit': '%', 'source': 'World Bank / IPU',
                     'sourceUrl': f'https://data.worldbank.org/indicator/SG.GEN.PARL.ZS?locations={iso}',
                     'definitionId': 'WB-SG.GEN.PARL.ZS',
                     'definition': indicators[indicator_id]['description']})
    if not rows:
        raise ValueError('World Bank returned no usable observations')
    LOG.info('World Bank: %d parliamentary representation observations', len(rows))
    return rows



# Eurostat country-code mapping (Eurostat GEO -> ISO 3166-1 alpha-3).
EUROSTAT_GEO_TO_ISO3 = {
    'BE':'BEL','BG':'BGR','CZ':'CZE','DK':'DNK','DE':'DEU','EE':'EST','IE':'IRL','EL':'GRC',
    'ES':'ESP','FR':'FRA','HR':'HRV','IT':'ITA','CY':'CYP','LV':'LVA','LT':'LTU','LU':'LUX',
    'HU':'HUN','MT':'MLT','NL':'NLD','AT':'AUT','PL':'POL','PT':'PRT','RO':'ROU','SI':'SVN',
    'SK':'SVK','FI':'FIN','SE':'SWE','IS':'ISL','NO':'NOR','CH':'CHE','UK':'GBR',
    'ME':'MNE','MK':'MKD','AL':'ALB','RS':'SRB','TR':'TUR','BA':'BIH','XK':'XKX',
}


def _jsonstat_observations(payload: dict):
    """Yield (dimension_codes, value, status) from a sparse JSON-stat 2.0 dataset."""
    ids = payload.get('id') or []
    sizes = payload.get('size') or []
    dimensions = payload.get('dimension') or {}
    values = payload.get('value') or {}
    statuses = payload.get('status') or {}
    if not ids or len(ids) != len(sizes) or not isinstance(values, dict):
        raise ValueError('Unexpected Eurostat JSON-stat structure')

    code_lists = []
    for dim_id in ids:
        category = dimensions.get(dim_id, {}).get('category', {})
        index = category.get('index', {})
        if isinstance(index, list):
            codes = index
        elif isinstance(index, dict):
            codes = [None] * len(index)
            for code, position in index.items():
                codes[int(position)] = code
        else:
            raise ValueError(f'Missing category index for dimension {dim_id}')
        code_lists.append(codes)

    total = 1
    for size in sizes:
        total *= int(size)

    for flat_key, raw_value in values.items():
        if raw_value is None:
            continue
        position = int(flat_key)
        coords = [0] * len(sizes)
        for i in range(len(sizes) - 1, -1, -1):
            size = int(sizes[i])
            coords[i] = position % size
            position //= size
        codes = {dim_id: code_lists[i][coords[i]] for i, dim_id in enumerate(ids)}
        flag = statuses.get(str(flat_key)) if isinstance(statuses, dict) else None
        yield codes, raw_value, flag


def eurostat_gender_pay_gap(indicators: dict) -> list:
    """Fetch Eurostat's annual unadjusted gender pay gap for B-S_X_O activities."""
    indicator_id = 'gender_pay_gap'
    if indicator_id not in indicators:
        LOG.warning('Eurostat skipped: indicator %s is absent from data.json', indicator_id)
        return []

    dataset = 'earn_gr_gpgr2'
    filters = {'lang': 'en', 'freq': 'A', 'unit': 'PC', 'nace_r2': 'B-S_X_O'}
    url = f'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/{dataset}?{urlencode(filters)}'
    payload = json.loads(fetch(url).decode('utf-8'))
    if payload.get('class') != 'dataset':
        raise ValueError('Eurostat response is not a JSON-stat dataset')

    rows = []
    for codes, raw_value, flag in _jsonstat_observations(payload):
        geo = EUROSTAT_GEO_TO_ISO3.get(str(codes.get('geo', '')).upper())
        year = codes.get('time')
        if not geo or not str(year).isdigit():
            # Excludes EU/euro-area aggregates and non-country geo codes.
            continue
        try:
            value = float(raw_value)
        except (TypeError, ValueError):
            continue
        if not valid_value(indicators[indicator_id], value):
            LOG.warning('Eurostat out-of-range value ignored: %s %s %s', geo, year, value)
            continue
        row = {
            'geo': geo,
            'indicator': indicator_id,
            'year': int(year),
            'value': value,
            'unit': '%',
            'source': 'Eurostat',
            'sourceUrl': f'https://ec.europa.eu/eurostat/databrowser/view/{dataset}/default/table?lang=en',
            'datasetCode': dataset,
            'definitionId': 'EUROSTAT-EARN_GR_GPGR2-A-PC-B-S_X_O',
            'definition': (
                'Kiigazítatlan nemek közötti bérkülönbség: a férfi és női alkalmazottak '
                'átlagos bruttó órakeresete közötti különbség a férfiak átlagos bruttó '
                'órakeresetének százalékában. Éves adat; ipar, építőipar és szolgáltatások '
                '(a közigazgatás, védelem és kötelező társadalombiztosítás kivételével); '
                'Structure of Earnings Survey módszertan.'
            ),
            'status': flag,
        }
        rows.append(row)

    if not rows:
        raise ValueError('Eurostat returned no usable country observations for gender pay gap')
    LOG.info('Eurostat gender pay gap: %d observations', len(rows))
    return rows



def eurostat_employment_rates(indicators: dict) -> list:
    """Fetch annual employment rates for women and men aged 20–64 from Eurostat.

    The gender gap is derived only where both sex-specific observations exist:
    female rate minus male rate, in percentage points.
    """
    required = ('employment_rate_female', 'employment_rate_male', 'employment_gap')
    missing = [indicator_id for indicator_id in required if indicator_id not in indicators]
    if missing:
        LOG.warning('Eurostat employment skipped; missing indicator metadata: %s', ', '.join(missing))
        return []

    dataset = 'lfsi_emp_a'
    base_filters = {
        'lang': 'en',
        'freq': 'A',
        'indic_em': 'EMP_LFS',
        'age': 'Y20-64',
        'unit': 'PC_POP',
    }
    by_sex = {}
    for sex_code, indicator_id in (('F', 'employment_rate_female'), ('M', 'employment_rate_male')):
        filters = {**base_filters, 'sex': sex_code}
        url = (
            f'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'
            f'{dataset}?{urlencode(filters)}'
        )
        payload = json.loads(fetch(url).decode('utf-8'))
        if payload.get('class') != 'dataset':
            raise ValueError(f'Eurostat {dataset} response for sex={sex_code} is not a JSON-stat dataset')

        sex_rows = {}
        for codes, raw_value, flag in _jsonstat_observations(payload):
            geo_code = str(codes.get('geo', '')).upper()
            geo = EUROSTAT_GEO_TO_ISO3.get(geo_code)
            year = codes.get('time')
            if not geo or not str(year).isdigit():
                continue  # Exclude aggregates and non-country geo codes.
            try:
                value = float(raw_value)
            except (TypeError, ValueError):
                continue
            if not 0 <= value <= 100:
                LOG.warning('Eurostat employment out-of-range value ignored: %s %s %s %s', geo, year, sex_code, value)
                continue
            key = (geo, int(year))
            sex_rows[key] = {
                'geo': geo,
                'indicator': indicator_id,
                'year': int(year),
                'value': value,
                'unit': '%',
                'source': 'Eurostat',
                'sourceUrl': f'https://ec.europa.eu/eurostat/databrowser/view/{dataset}/default/table?lang=en',
                'datasetCode': dataset,
                'definitionId': f'EUROSTAT-{dataset}-A-EMP_LFS-{sex_code}-Y20-64-PC_POP',
                'definition': indicators[indicator_id]['description'],
                'status': flag,
                'sex': sex_code,
                'ageGroup': 'Y20-64',
            }
        if not sex_rows:
            raise ValueError(f'Eurostat returned no usable employment observations for sex={sex_code}')
        by_sex[sex_code] = sex_rows
        LOG.info('Eurostat employment rate (%s): %d observations', sex_code, len(sex_rows))

    rows = list(by_sex['F'].values()) + list(by_sex['M'].values())
    female, male = by_sex['F'], by_sex['M']
    common_keys = sorted(set(female) & set(male))
    for geo, year in common_keys:
        f_row, m_row = female[(geo, year)], male[(geo, year)]
        rows.append({
            'geo': geo,
            'indicator': 'employment_gap',
            'year': year,
            'value': round(f_row['value'] - m_row['value'], 6),
            'unit': 'százalékpont',
            'source': 'Eurostat (számított mutató)',
            'sourceUrl': f'https://ec.europa.eu/eurostat/databrowser/view/{dataset}/default/table?lang=en',
            'datasetCode': dataset,
            'definitionId': f'EUROSTAT-{dataset}-A-EMP_LFS-F_MINUS_M-Y20-64-PC_POP',
            'definition': indicators['employment_gap']['description'],
            'components': {
                'female': f_row['value'],
                'male': m_row['value'],
                'operation': 'female_minus_male',
            },
            'status': {'female': f_row.get('status'), 'male': m_row.get('status')},
            'ageGroup': 'Y20-64',
        })
    LOG.info('Eurostat employment gap: %d paired observations', len(common_keys))
    return rows



def eurostat_education_rates(indicators: dict) -> list:
    """Fetch annual education indicators from Eurostat EU-LFS for F, M and TOTAL.

    The public UI uses only the official Eurostat sex=T aggregate series. Female
    and male series are retained in the data archive for transparency, but are
    not shown as separate education indicators. No averages are estimated.
    """
    specs = [
        {
            'dataset': 'edat_lfse_03',
            'female_id': 'tertiary_education_female',
            'male_id': 'tertiary_education_male',
            'total_id': 'tertiary_education_total',
            'filters': {'freq': 'A', 'unit': 'PC', 'age': 'Y25-34', 'isced11': 'ED5-8'},
            'definition_id': 'EUROSTAT-edat_lfse_03-A-PC-Y25-34-ED5-8',
            'age_group': 'Y25-34',
            'definition': (
                'A 25–34 éves népesség azon részének aránya nemek szerint, amely '
                'felsőfokú végzettséggel rendelkezik; ISCED 2011 5–8. szint; '
                'EU Labour Force Survey.'
            ),
        },
        {
            'dataset': 'edat_lfse_14',
            'female_id': 'early_leavers_female',
            'male_id': 'early_leavers_male',
            'total_id': 'early_leavers_total',
            'filters': {'freq': 'A', 'unit': 'PC', 'age': 'Y18-24', 'wstatus': 'POP'},
            'definition_id': 'EUROSTAT-edat_lfse_14-A-PC-Y18-24-POP',
            'age_group': 'Y18-24',
            'definition': (
                'A 18–24 éves népesség azon részének aránya nemek szerint, amely '
                'legfeljebb alsó középfokú végzettségű, és a felmérést megelőző '
                'négy hétben nem vett részt oktatásban vagy képzésben; EU-LFS.'
            ),
        },
    ]

    all_rows = []
    for spec in specs:
        dataset = spec['dataset']
        try:
            dataset_rows = []
            for sex_code, sex_label, indicator_id in (
                ('F', 'nők', spec['female_id']),
                ('M', 'férfiak', spec['male_id']),
                ('T', 'teljes népesség', spec['total_id']),
            ):
                if indicator_id not in indicators:
                    raise ValueError(f'Missing indicator metadata: {indicator_id}')
                filters = {'lang': 'en', **spec['filters'], 'sex': sex_code}
                url = (
                    f'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'
                    f'{dataset}?{urlencode(filters)}'
                )
                payload = json.loads(fetch(url).decode('utf-8'))
                if payload.get('class') != 'dataset':
                    raise ValueError(f'Eurostat {dataset} response for sex={sex_code} is not JSON-stat')

                batch = []
                for codes, raw_value, flag in _jsonstat_observations(payload):
                    geo = EUROSTAT_GEO_TO_ISO3.get(str(codes.get('geo', '')).upper())
                    year = codes.get('time')
                    if not geo or not str(year).isdigit():
                        continue
                    try:
                        value = float(raw_value)
                    except (TypeError, ValueError):
                        continue
                    if not 0 <= value <= 100:
                        LOG.warning(
                            'Eurostat education out-of-range ignored: %s %s %s %s %s',
                            dataset, geo, year, sex_code, value
                        )
                        continue
                    batch.append({
                        'geo': geo,
                        'indicator': indicator_id,
                        'year': int(year),
                        'value': value,
                        'unit': '%',
                        'source': 'Eurostat',
                        'sourceUrl': f'https://ec.europa.eu/eurostat/databrowser/view/{dataset}/default/table?lang=en',
                        'datasetCode': dataset,
                        'definitionId': f"{spec['definition_id']}-{sex_code}",
                        'definition': spec['definition'],
                        'status': flag,
                        'sex': sex_code,
                        'ageGroup': spec['age_group'],
                    })
                if not batch:
                    raise ValueError(
                        f'Eurostat returned no usable {sex_label} observations for {dataset}'
                    )
                dataset_rows.extend(batch)
                LOG.info('Eurostat education %s (%s): %d observations', dataset, sex_label, len(batch))
            # Commit the dataset only when female, male and official TOTAL series
            # were all retrieved. Existing observations remain untouched on failure.
            all_rows.extend(dataset_rows)
        except Exception as exc:
            LOG.exception('Eurostat education dataset %s failed; previous values retained: %s', dataset, exc)

    if not all_rows:
        raise ValueError('No usable Eurostat education observations were retrieved')
    return all_rows


def configured_csv_sources(config: dict, indicators: dict) -> list:
    rows = []
    for source in config.get('csvSources', []):
        url = os.getenv(source['urlEnv'], '').strip()
        if not url:
            LOG.info('%s skipped: %s is not configured', source['name'], source['urlEnv'])
            continue
        try:
            text = fetch(url).decode('utf-8-sig')
            reader = csv.DictReader(io.StringIO(text))
            required = [source['geoColumn'], source['yearColumn'], source['valueColumn']]
            if not reader.fieldnames or any(c not in reader.fieldnames for c in required):
                raise ValueError(f'CSV must contain columns: {required}')
            indicator = indicators[source['indicator']]
            batch = []
            for line, item in enumerate(reader, start=2):
                try:
                    geo = (item[source['geoColumn']] or '').strip().upper()
                    year = int(item[source['yearColumn']])
                    value = float((item[source['valueColumn']] or '').replace(',', '.'))
                    if len(geo) != 3 or not valid_value(indicator, value):
                        raise ValueError('Invalid country code or value range')
                    batch.append({'geo': geo, 'indicator': source['indicator'], 'year': year,
                                  'value': value, 'unit': source.get('unit', indicator['unit']),
                                  'source': source['provider'], 'sourceUrl': url,
                                  'definitionId': source['definitionId'],
                                  'definition': indicator['description'], 'license': source.get('license')})
                except Exception as exc:
                    LOG.warning('%s row %d ignored: %s', source['name'], line, exc)
            if not batch:
                raise ValueError('No valid rows in source file')
            rows.extend(batch)
            LOG.info('%s: %d observations', source['name'], len(batch))
        except Exception as exc:
            LOG.exception('%s failed; previous values will be retained: %s', source['name'], exc)
    return rows



def ensure_education_total_indicators(data: dict) -> None:
    """Register aggregate Eurostat education indicators used by the UI."""
    metadata = [
        {
            'id': 'tertiary_education_total',
            'name': 'Felsőfokú végzettségűek aránya',
            'category': 'Oktatás', 'unit': '%',
            'description': 'A 25–34 éves teljes népesség azon részének aránya, amely felsőfokú végzettséggel rendelkezik (ISCED 2011: 5–8. szint). Az Eurostat hivatalos sex=T összesített EU-LFS adata; nem a női és férfi értékek egyszerű átlaga.',
            'source': 'Eurostat',
            'url': 'https://ec.europa.eu/eurostat/databrowser/view/edat_lfse_03/default/table?lang=en',
            'direction': 'context', 'frequency': 'éves'
        },
        {
            'id': 'early_leavers_total',
            'name': 'Korai iskolaelhagyók aránya',
            'category': 'Oktatás', 'unit': '%',
            'description': 'A 18–24 éves teljes népesség azon részének aránya, amely legfeljebb alsó középfokú végzettségű, és nem vesz részt oktatásban vagy képzésben. Az Eurostat hivatalos sex=T összesített EU-LFS adata; nem a női és férfi értékek egyszerű átlaga.',
            'source': 'Eurostat',
            'url': 'https://ec.europa.eu/eurostat/databrowser/view/edat_lfse_14/default/table?lang=en',
            'direction': 'context', 'frequency': 'éves'
        }
    ]
    existing = {item.get('id') for item in data.get('indicators', [])}
    changed = False
    for item in metadata:
        if item['id'] not in existing:
            data.setdefault('indicators', []).append(item)
            changed = True
    return changed

def main() -> int:
    data = json.loads(DATA_FILE.read_text(encoding='utf-8'))
    config = json.loads(CONFIG_FILE.read_text(encoding='utf-8'))
    metadata_changed = ensure_education_total_indicators(data)
    indicators = {x['id']: x for x in data.get('indicators', [])}
    new_rows = []
    for name, adapter in [('World Bank parliament', lambda: world_bank_parliament(indicators)),
                          ('Eurostat gender pay gap', lambda: eurostat_gender_pay_gap(indicators)),
                          ('Eurostat employment rates', lambda: eurostat_employment_rates(indicators)),
                          ('Eurostat education rates', lambda: eurostat_education_rates(indicators)),
                          ('configured source exports', lambda: configured_csv_sources(config, indicators))]:
        try:
            new_rows.extend(adapter())
        except Exception as exc:
            LOG.exception('%s failed; old values remain unchanged: %s', name, exc)
    if not new_rows:
        if metadata_changed:
            serialized = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
            DATA_FILE.write_text(serialized, encoding='utf-8')
            PUBLIC_DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
            PUBLIC_DATA_FILE.write_text(serialized, encoding='utf-8')
            LOG.warning('No new observations retrieved; saved the new education indicator metadata only.')
        else:
            LOG.warning('No new source data retrieved. data.json is left unchanged.')
        return 0
    # Keep old observations if a source is down; replace only matching geo/indicator/year/definition keys.
    data['observations'] = upsert(data.get('observations', []), new_rows)
    data['generatedAt'] = datetime.now(timezone.utc).isoformat()
    data['lastSuccessfulUpdate'] = data['generatedAt']
    serialized = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
    DATA_FILE.write_text(serialized, encoding='utf-8')
    # Vite serves files from /public at the site root. Keep its runtime data
    # mirror in sync with the canonical updater output.
    PUBLIC_DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    PUBLIC_DATA_FILE.write_text(serialized, encoding='utf-8')
    LOG.info('Updated data.json and public mirror with %d new observations; total=%d', len(new_rows), len(data['observations']))
    return 0

if __name__ == '__main__':
    sys.exit(main())
