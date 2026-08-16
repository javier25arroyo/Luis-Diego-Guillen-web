# CI/CD con GitHub Actions — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Nota de actualización (post-implementación):** este plan se escribió cuando
> Vercel era la plataforma de frontend asumida. Esa decisión se revirtió
> después: `BKL-01` en `BACKLOG_DESPLIEGUE.md` cerró con **Cloudflare
> Workers** como plataforma de producción del frontend, y no llegó a existir
> ni el adaptador `@astrojs/vercel` ni un archivo `DEPLOY_VERCEL.md` en el
> repo. Las referencias a Vercel que siguen abajo describen el supuesto
> original de esta sesión de planificación, no la arquitectura vigente — se
> conservan para que el historial de decisiones sea legible, pero para
> desplegar hoy usa `DEPLOY_CLOUDFLARE.md`. Los dos workflows sí se
> implementaron tal como describe este plan (`Task 1` y `Task 2` están
> cerrados) y siguen vigentes: validan pull requests y tags, pero **ninguno
> despliega** — ese paso pendiente es `BKL-15`.

**Goal:** Dos workflows de GitHub Actions: uno que valida cada pull request hacia `main` (install reproducible + test + build), y otro que se activa solo con un tag `vX.Y.Z` para revalidar esa versión y dejar un registro trazable del release. Ninguno de los dos despliega directamente a Vercel: Vercel despliega producción por su propia integración de Git una vez el proyecto quede conectado desde su dashboard (fuera del alcance de este plan).

**Architecture:** Dos archivos YAML independientes en `.github/workflows/`. `pr-validation.yml` corre en cada PR hacia `main`. `release.yml` corre solo cuando se empuja un tag que matchea `v*.*.*`; primero valida con un script bash que el tag cumple `^v[0-9]+\.[0-9]+\.[0-9]+$` exacto (rechaza `-rc`, `-beta`), que el commit taggeado es ancestro de `main`, y que `package.json` coincide con el tag; solo entonces reinstala, testea, compila y escribe un resumen con tag/SHA/fecha en `$GITHUB_STEP_SUMMARY`.

**Tech Stack:** GitHub Actions, `pnpm/action-setup@v4`, `actions/setup-node@v4`, `actions/checkout@v4`, pnpm 11, Node 20, bash.

## Global Constraints

- Tag de release válido: exactamente `^v[0-9]+\.[0-9]+\.[0-9]+$` (sin prerelease). Fuente: `docs/superpowers/specs/2026-07-19-production-release-workflow-design.md`.
- El campo `version` de `package.json` debe coincidir con el tag sin el prefijo `v`.
- Instalación reproducible siempre con `pnpm install --frozen-lockfile`.
- Node.js 20.x o superior (fuente: `DEPLOY_VERCEL.md`).
- `main` es la única rama integrable; no existen ramas `release/*` ni `staging`.
- Este plan NO configura protección de rama ni secrets de despliegue (decisión explícita de esta sesión: se difiere hasta que el proyecto Vercel esté conectado vía su dashboard).
- No se modifica `astro.config.mjs` ni el workflow existente `.github/workflows/deploy-pages.yml`.

---

### Task 1: Workflow de validación de pull requests

**Files:**
- Create: `.github/workflows/pr-validation.yml`

**Interfaces:**
- Produces: un check de GitHub llamado `Validar PR / validate` que aparece en cada PR hacia `main`. Task 3 lo usa para confirmar que el pipeline realmente corre.

- [ ] **Step 1: Crear el workflow**

```yaml
name: Validar PR

on:
  pull_request:
    branches: [main]

concurrency:
  group: pr-validation-${{ github.event.pull_request.number }}
  cancel-in-progress: true

jobs:
  validate:
    name: validate
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Configurar pnpm
        uses: pnpm/action-setup@v4
        with:
          version: 11

      - name: Configurar Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Instalar dependencias
        run: pnpm install --frozen-lockfile

      - name: Ejecutar pruebas
        run: pnpm test

      - name: Compilar
        run: pnpm build
```

- [ ] **Step 2: Validar sintaxis YAML localmente**

Run: `python -c "import yaml,sys; yaml.safe_load(open('.github/workflows/pr-validation.yml'))" 2>&1 || node -e "require('yaml').parse(require('fs').readFileSync('.github/workflows/pr-validation.yml','utf8'))"`

Si ninguna herramienta está disponible, al menos correr `git diff --check` y una revisión visual de indentación (YAML es sensible a espacios). Expected: sin error de parseo.

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/pr-validation.yml
git commit -m "ci: agregar validacion de pull requests hacia main"
```

---

### Task 2: Workflow de release por tag

**Files:**
- Create: `.github/workflows/release.yml`

**Interfaces:**
- Consumes: ninguno de Task 1 (workflow independiente).
- Produces: un run de Actions visible en `gh run list --workflow=release.yml`, con resumen en la pestaña "Summary" del run mostrando tag, SHA y fecha. Task 3 lo usa para confirmar que corre y falla/pasa correctamente.

- [ ] **Step 1: Crear el workflow**

```yaml
name: Release

on:
  push:
    tags:
      - 'v*.*.*'

jobs:
  release:
    name: release
    runs-on: ubuntu-latest
    steps:
      - name: Checkout con historial completo
        uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Validar formato del tag
        run: |
          TAG="${GITHUB_REF#refs/tags/}"
          if ! [[ "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
            echo "::error::El tag '$TAG' no cumple el formato vMAJOR.MINOR.PATCH (sin prerelease)"
            exit 1
          fi
          echo "TAG=$TAG" >> "$GITHUB_ENV"

      - name: Verificar que el commit pertenece a main
        run: |
          git fetch origin main --unshallow 2>/dev/null || git fetch origin main
          if ! git merge-base --is-ancestor "$GITHUB_SHA" origin/main; then
            echo "::error::El commit $GITHUB_SHA del tag $TAG no pertenece a main"
            exit 1
          fi

      - name: Verificar version de package.json contra el tag
        run: |
          PKG_VERSION=$(node -p "require('./package.json').version")
          EXPECTED="${TAG#v}"
          if [ "$PKG_VERSION" != "$EXPECTED" ]; then
            echo "::error::package.json tiene la version $PKG_VERSION pero el tag exige $EXPECTED"
            exit 1
          fi

      - name: Configurar pnpm
        uses: pnpm/action-setup@v4
        with:
          version: 11

      - name: Configurar Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Instalar dependencias
        run: pnpm install --frozen-lockfile

      - name: Ejecutar pruebas
        run: pnpm test

      - name: Compilar
        run: pnpm build

      - name: Registrar el release en el resumen
        run: |
          {
            echo "### Release $TAG"
            echo "- Commit: $GITHUB_SHA"
            echo "- Fecha: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
          } >> "$GITHUB_STEP_SUMMARY"
```

- [ ] **Step 2: Validar sintaxis YAML localmente**

Mismo comando que Task 1 Step 2, apuntando a `.github/workflows/release.yml`.

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/release.yml
git commit -m "ci: agregar workflow de release activado por tag"
```

---

### Task 3: Verificación end-to-end en GitHub

Este task requiere empujar una rama, abrir un PR y empujar un tag de prueba al remoto `origin` (`https://github.com/javier25arroyo/Luis-Diego-Guillen-web.git`). Son acciones visibles en el repositorio compartido: **pedir confirmación explícita al usuario antes de ejecutar cada push/PR/tag**, tal como indica el protocolo de acciones riesgosas de esta sesión.

**Files:** ninguno (solo verificación).

- [ ] **Step 1: Rama y PR de prueba para `pr-validation.yml`**

Pedir confirmación, luego:

```bash
git switch -c ci/test-pr-validation
git commit --allow-empty -m "test: disparar validacion de PR"
git push -u origin ci/test-pr-validation
gh pr create --title "test: validar pipeline de PR" --body "PR de prueba para verificar pr-validation.yml. Se cierra sin mergear." --base main
```

- [ ] **Step 2: Confirmar que el check corrió y pasó**

Run: `gh pr checks ci/test-pr-validation --watch`
Expected: el check `validate` termina en `pass`.

- [ ] **Step 3: Cerrar y limpiar el PR de prueba**

Pedir confirmación, luego:

```bash
gh pr close ci/test-pr-validation --delete-branch
```

- [ ] **Step 4: Tag de prueba para `release.yml` (caso válido)**

`package.json` ya tiene `"version": "1.0.0"`. Pedir confirmación, luego, desde `main` actualizado:

```bash
git switch main
git pull --ff-only origin main
git tag -a v1.0.0 -m "Release de prueba v1.0.0"
git push origin v1.0.0
```

- [ ] **Step 5: Confirmar que el release workflow corrió y pasó**

Run: `gh run list --workflow=release.yml --limit 1` y luego `gh run view <run-id> --log`
Expected: conclusion `success`, el resumen muestra `Release v1.0.0`, el SHA correcto y la fecha.

- [ ] **Step 6: Caso de error esperado — tag con formato inválido**

Pedir confirmación, luego:

```bash
git tag -a v1.0.0-rc.1 -m "Tag invalido de prueba"
git push origin v1.0.0-rc.1
```

Run: `gh run list --workflow=release.yml --limit 1` tras el push.
Expected: conclusion `failure`, con el mensaje `El tag 'v1.0.0-rc.1' no cumple el formato vMAJOR.MINOR.PATCH`.

- [ ] **Step 7: Limpiar los tags de prueba**

Pedir confirmación, luego:

```bash
git tag -d v1.0.0 v1.0.0-rc.1
git push origin :refs/tags/v1.0.0 :refs/tags/v1.0.0-rc.1
```

Nota: si `v1.0.0` se quiere conservar como el primer release real del proyecto (ya que `package.json` está en `1.0.0`), preguntar al usuario antes de borrarlo — puede que prefiera dejarlo como tag oficial en vez de borrarlo como "de prueba".

---

## Fuera de alcance de este plan

- Configurar `VERCEL_TOKEN`/`VERCEL_ORG_ID`/`VERCEL_PROJECT_ID` y un paso de deploy explícito por Vercel CLI: quedó sin efecto, la plataforma de producción es Cloudflare Workers (`BKL-01`). El equivalente vigente — configurar `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID` y un paso de `wrangler deploy` — es `BKL-15` en `BACKLOG_DESPLIEGUE.md`, documentado en `DEPLOY_CLOUDFLARE.md` sección 6.
- Protección de la rama `main` y checks requeridos: el usuario pidió dejarlo para después.
- Cualquier cambio a `.github/workflows/deploy-pages.yml` (el archivo ya no existe en el repo, retirado tras cerrarse `BKL-05`) o a `astro.config.mjs`.
