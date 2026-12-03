# KrillData catalog

The open catalog of [KrillData](https://data.openkrill.app): every endpoint you can call with one KrillData key, as
data. One JSON file per endpoint, a JSON Schema for each file, and the live success rate and speed of every provider.

- `catalog/endpoints/<platform>/<resource>.json`: one endpoint (a `/` in the resource is a `.` in the file name)
- `catalog/platforms.json`: platforms and their endpoints, in catalog order
- `catalog/schema/`: JSON Schema (2020-12) for an endpoint, its input, the response and `health.json`
- `health.json`: measured health per provider, refreshed hourly from `https://data.openkrill.app/v1/utility/health`

## An endpoint

```json
{
  "id": "arxiv/search",
  "name": "Arxiv search",
  "description": "arXiv papers matching a query, newest submission first, with authors and abstract.",
  "tier": 1,
  "freshness": "search",
  "input": { "type": "object", "properties": { "query": { "type": "string", "minLength": 1, "maxLength": 120, "description": "Search text" }, "limit": { "type": "integer", "minimum": 1, "maximum": 50, "default": 10, "description": "1-50, default 10" } }, "required": ["query"] },
  "output": { "$ref": "../../schema/unified-response.schema.json" },
  "providers": [
    { "id": "krilldata", "binding": "own:arxiv/search" },
    { "id": "agent-tools", "binding": "agent-tools:arxiv.works.list", "params": { "query": "q", "limit": "page_size" } }
  ],
  "price_micro_usd": 2000,
  "rails": ["card", "grant", "x402"],
  "legal": { "verdict": "clean", "note": "Cleared by KrillData's 2026-11-30 legal and terms audit: the source's terms and licence allow us to serve it." },
  "status": "listed"
}
```

Call it with `GET https://data.openkrill.app/v1/arxiv/search?query=sqlite` and an `x-api-key` header, or with the
`call_endpoint` MCP tool at `https://data.openkrill.app/mcp`. The price is per live call in micro-USD (1 USD =
1,000,000): `2000` is 0.002 USD. A cached, empty or failed answer costs 0. `rails` says which balances can pay: `card`
(card packs), `grant` (the free sign-up credit) and `x402` (USDC). KrillData Social endpoints (`status: "social"`)
take `x402` only.

`providers` lists who can fulfil the call. With more than one, KrillData can route by measured health and fail over
once; today it serves from the first and only logs what health would pick.

## health.json

Per endpoint, per provider, over 7 days: `success_rate` (0-1, the share of calls the provider answered), `p50_ms` and
`p95_ms` over successful calls, and `samples`, a bucket of the call count. The headline numbers merge the daily
`probes` with real `traffic` once a provider has 20 or more real calls (`includes_traffic`); below that they are the
probes' alone, and the traffic and 24-hour slices say `withheld`. Real traffic counts cache misses only; a 5xx or an
upstream failure counts against the provider, a 4xx (bad params, no balance) is the caller's and is left out.
`last_ok_day` is the day of the last successful call. `null` means no calls yet.

## Send a pull request

**A new provider for an existing endpoint.** Add it to the endpoint's `providers`. The provider must be one KrillData
can run (`krilldata` or `agent-tools` today), and `params` maps each input name to the provider's own name when they
differ. Say in the PR why it is a good second source and link its terms.

**A new endpoint.** Add `catalog/endpoints/<platform>/<resource>.json` and list the resource in
`catalog/platforms.json`. Write `id`, `name`, `description` (one line an agent can pick it from), `tier`, `freshness`
and `input`; leave `providers` empty, set `"status": "stub"`, `"legal": { "verdict": "unaudited", "note": "" }`,
`"rails": ["card", "grant", "x402"]` and the tier's price (`tier` 1 = 2000, 5 = 7500, 10 = 15000), and put the
source's terms URL in the PR. Price, rails, legal verdict and status are generated from KrillData's code once merged, and an endpoint goes live only once it has an adapter, a probe and a legal and terms audit
(we serve only data that is clean for us to serve).

**A fix.** A wrong description, a missing param or a param the source accepts that we do not: edit the file.

`npm ci && npm run check` validates everything against the schema; CI runs the same check on every pull request.
Merged changes flow back into KrillData, and this repo is regenerated from it after each release, so the two never
drift.

## Licence

The catalog (the JSON files, schemas and health numbers in this repository) is MIT. It describes KrillData's API; it
does not contain or license any data from the sources it names. Data returned by a call stays under each source's own
terms and licence, which the call's response names.
