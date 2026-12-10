"""Query public Maven coordinates against OSV; run gradlew securityInventory first."""
import json
from pathlib import Path
from urllib.request import Request, urlopen

folder = Path('build/reports/security')
modules = json.loads((folder / 'dependencies.json').read_text(encoding='utf-8'))
queries = [{'package': {'ecosystem': 'Maven', 'name': f"{item['group']}:{item['name']}"},
            'version': item['version']} for item in modules]
request = Request('https://api.osv.dev/v1/querybatch',
                  data=json.dumps({'queries': queries}).encode(),
                  headers={'Content-Type': 'application/json'})
with urlopen(request, timeout=90) as response:
    matches = json.load(response)['results']
findings = [{'dependency': item, 'vulnerabilities': result['vulns']}
            for item, result in zip(modules, matches) if result.get('vulns')]
report = {'checked': len(modules), 'source': 'https://osv.dev', 'findings': findings}
(folder / 'osv.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
print(f'OSV checked {len(modules)} runtime dependencies; {len(findings)} have advisories.')
for finding in findings:
    item = finding['dependency']
    print(f"{item['group']}:{item['name']}:{item['version']}",
          ', '.join(v['id'] for v in finding['vulnerabilities']))
raise SystemExit(1 if findings else 0)
