# Radar Eleitoral 2026

Painel mobile-first de apuração quase em tempo real para o 2º turno presidencial de 2026. Consome somente arquivos públicos do TSE, sem estimar nem completar valores ausentes.

## Rodar localmente

Requer Node.js 20 ou mais recente.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abra `http://localhost:5173`. Para validar a UI com o 1º turno já encerrado, use `VITE_ELEICAO=6257`. Para testar viradas de liderança com dados simulados, abra `http://localhost:5173/?demo=1`; a interface exibe permanentemente o rótulo **DEMO**.

Comandos de qualidade:

```bash
npm run fixtures   # atualiza as fixtures diretamente no TSE
npm test           # testa schema, normalização e fixtures
npm run build      # typecheck e build de produção
npm run preview    # serve o build em http://localhost:4173
```

## Variáveis

| Variável | Padrão | Uso |
| --- | --- | --- |
| `VITE_ELEICAO` | 2º turno descoberto no TSE | Força `6257` ou `6258`; o código é validado contra `ele-c.json`. |
| `VITE_TSE_PROXY_BASE` | vazio | URL do proxy, por exemplo `/api/tse`. |
| `VITE_REPLAY` | `false` | Habilita o replay de demonstração. |
| `VITE_POLL_NATIONAL_MS` | `20000` | Polling nacional. |
| `VITE_POLL_SCOPE_MS` | `45000` | Polling da UF/município selecionado. |
| `VITE_POLL_UFS_MS` | `90000` | Polling da grade de UFs quando visível. |

## Endpoints usados

- `comum/config/ele-c.json`: descoberta de ciclo, pleito, turno e cargo; em 2026 o 2º turno aparece como `cdt2` do pleito presidencial do primeiro turno.
- `{ciclo}/{eleicao}/dados/{uf}/{abrangencia}-c0001-e{eleicao_6_digitos}-u.json`: resultado unificado do Brasil, UF ou município.
- `{ciclo}/{eleicao}/config/mun-e{eleicao_6_digitos}-cm.json`: nomes e códigos TSE/IBGE dos municípios.
- `{ciclo}/{eleicao}/fotos/br/{sqcand}.jpeg`: foto da candidatura.

O painel não usa o caminho legado `dados-simplificados/*-r.json`.

## Validação real feita em 25/10/2026

As respostas brutas e o relatório de headers ficam em [`fixtures`](./fixtures):

- `ele-c.json`: HTTP 200; confirmou ciclo `ele2026`, primeiro turno `6257`, segundo turno `6258` em `cdt2` e cargo Presidente `1`.
- `br-6257.json` e `sp-6257.json`: HTTP 200; schema real validado (`carg[].agr[].par[].cand[]`, `s`, `e`, `v`).
- `br-6258.json`: HTTP 200; arquivo existente, mas zerado antes da divulgação (`st=0`, `vvc=0`, `tf=n`).
- `municipios-6258.json`: HTTP 200; lista real com códigos TSE e IBGE.
- A origem respondeu `Access-Control-Allow-Origin: http://localhost:5173`, `ETag` e `Last-Modified`. O preflight aceitou `If-None-Match` e `If-Modified-Since`, por isso o modo direto é o padrão.

O cliente envia validadores condicionais, compara o hash do JSON e mantém a última leitura válida no `localStorage`. O TanStack Query pausa o polling em segundo plano, busca imediatamente ao recuperar foco e usa backoff exponencial em falhas.

### Origem das novas totalizações

Na seção “Disputa nos estados”, o painel compara `s.st` (seções totalizadas) de cada UF com a leitura anterior. Quando o valor aumenta, a UF recebe o marcador **apurando agora**, o incremento de seções e o horário em que a mudança foi detectada. Essa informação é uma comparação determinística dos snapshots oficiais; o TSE não publica no resultado unificado a procedência de cada lote nacional.

## CORS e proxy

O acesso direto funcionou no localhost durante a validação. Como políticas por domínio podem mudar, o repositório inclui [`api/tse.ts`](./api/tse.ts), uma função serverless restrita aos caminhos esperados, com cache curto e propagação de ETag/Last-Modified. Para ativá-la na Vercel, configure:

```text
VITE_TSE_PROXY_BASE=/api/tse
```

## Deploy na Vercel

1. Importe o repositório na Vercel.
2. Framework preset: Vite; build `npm run build`; saída `dist` (já declarados em `vercel.json`).
3. Se o acesso direto ao TSE for bloqueado para o domínio final, defina `VITE_TSE_PROXY_BASE=/api/tse` e faça novo deploy.
4. Não habilite cache longo na função: resultados parciais devem expirar rapidamente.

## Comportamento de segurança de dados

- 404 ou arquivo zerado do 2º turno: mostra “Aguardando divulgação do TSE” e continua consultando.
- Falha temporária: exibe a última leitura persistida com idade do dado.
- Nenhuma estimativa é calculada. Percentuais exibidos vêm do TSE; o replay é isolado e claramente rotulado como DEMO.

