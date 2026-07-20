# Diseño: flujo de ramas, versiones y producción

## Objetivo

Definir un estándar único y reproducible para integrar cambios, versionar el
sitio y publicar en producción. La versión pública se identifica por tags Git
anotados con el formato `vX.Y.Z` y solo se publica desde `main`.

## Alcance

Incluido:

- Convención de nombres y ciclo de vida de ramas.
- Reglas de integración a `main`.
- Versionado SemVer y relación entre `package.json` y los tags.
- Pipeline de validación y publicación que se implementará en GitHub Actions.
- Procedimiento de release, hotfix y rollback.

Fuera de alcance:

- Crear todavía el workflow de GitHub Actions.
- Configurar secretos, proveedor de hosting o credenciales de despliegue.
- Usar ramas permanentes `develop` o `release/*`.
- Soportar prereleases (`-rc`, `-beta`) en la primera versión del flujo.

## Decisión de arquitectura

Se adopta desarrollo basado en `main` con ramas cortas. `main` es la única
rama integrable y la fuente de cada despliegue de producción. Un tag estable
`vX.Y.Z` debe apuntar a un commit ya integrado en `main`; ese tag es el
artefacto de release y nunca se mueve ni se reutiliza.

No se usará GitFlow. Una rama `release/*` por versión duplicaría el estado de
producción, aumentaría los merges de mantenimiento y contradice la decisión de
publicar desde tags creados sobre `main`.

## Modelo de ramas

| Tipo | Patrón | Base | Destino | Uso |
| --- | --- | --- | --- | --- |
| Funcionalidad | `feature/<tema>` | `main` | `main` | Cambio de producto aislado. |
| Corrección | `fix/<tema>` | `main` | `main` | Corrección que no requiere una publicación urgente. |
| Documentación | `docs/<tema>` | `main` | `main` | Documentación o guías. |
| Mantenimiento | `chore/<tema>` | `main` | `main` | Dependencias, tooling o configuración. |
| Urgencia | `hotfix/<tema>` | `main` | `main` | Corrección prioritaria que se publicará en el siguiente patch. |

`<tema>` usa minúsculas, números y guiones: por ejemplo,
`feature/wordpress-contact-form` o `hotfix/fix-mobile-nav`.

No se crean ramas `release/*`, `production`, `staging` ni ramas personales
permanentes. Cada rama se elimina después de integrar su pull request.

## Integración a main

Todo cambio llega mediante pull request hacia `main`.

- La rama debe estar actualizada con `main` antes de integrarse.
- El pull request debe pasar instalación reproducible, pruebas y compilación.
- Al menos una revisión aprobada debe ser obligatoria cuando el repositorio
  tenga más de un mantenedor.
- No se hacen pushes directos a `main`.
- Se usa squash merge para que cada PR quede como un cambio atómico y fácil de
  revertir.

La protección de `main` y los checks requeridos son controles que se
configurarán en GitHub al implementar la automatización. Esta documentación no
los sustituye.

## Versionado

Se usa Semantic Versioning:

- `MAJOR`: cambios incompatibles para usuarios, URLs públicas, integración de
  contenido o forma de desplegar el sitio.
- `MINOR`: funcionalidad nueva compatible, por ejemplo una sección pública o
  una mejora editorial relevante.
- `PATCH`: correcciones, ajustes visuales compatibles, dependencias o cambios
  de contenido que no alteran contratos públicos.

El campo `version` de `package.json` y el tag deben coincidir, salvo por el
prefijo `v`: `package.json: 1.4.2` corresponde a `v1.4.2`. El tag es la fuente
de verdad para determinar qué commit llegó a producción.

Solo los tags que cumplan exactamente `vMAJOR.MINOR.PATCH` son releases de
producción; por ejemplo, `v1.4.2`. Un tag como `v1.4.2-rc.1` no activa el
despliegue de producción dentro de este diseño.

## Pipeline de producción

El workflow futuro tiene dos puntos de entrada:

1. Pull request hacia `main`: ejecuta validación sin desplegar.
2. Tag `vX.Y.Z`: valida de nuevo y despliega a producción.

### Validación de pull request

1. Hacer checkout del commit del PR.
2. Instalar dependencias con `pnpm install --frozen-lockfile`.
3. Ejecutar `pnpm test`.
4. Ejecutar `pnpm build`.
5. Informar el resultado como check requerido para integrar a `main`.

### Publicación mediante tag

1. Aceptar solo un tag que coincida con `^v[0-9]+\\.[0-9]+\\.[0-9]+$`.
2. Verificar que el commit etiquetado forma parte de `main`.
3. Verificar que `package.json` contiene la misma versión sin `v`.
4. Repetir instalación, pruebas y build desde el commit etiquetado.
5. Desplegar exactamente el resultado de ese build a producción.
6. Registrar en el resumen del workflow el tag, SHA y fecha de publicación.

Si cualquiera de los pasos falla, no hay despliegue. Corregir el problema
requiere un nuevo commit en `main` y un nuevo tag de patch; nunca se reemplaza
un tag publicado.

## Crear una rama de trabajo

```powershell
git switch main
git pull --ff-only origin main
git switch -c feature/wordpress-contact-form
```

Al terminar, se abre un pull request hacia `main`. Tras el squash merge, se
elimina la rama remota y local.

## Crear una versión de producción

Antes de publicar, `main` debe estar limpio, actualizado y con los checks
obligatorios en verde.

```powershell
git switch main
git pull --ff-only origin main
pnpm version patch --no-git-tag-version
git add package.json pnpm-lock.yaml
git commit -m "chore(release): v1.0.1"
git push origin main
git tag -a v1.0.1 -m "Release v1.0.1"
git push origin v1.0.1
```

Para un cambio de funcionalidad compatible se sustituye `patch` por `minor`;
para una incompatibilidad deliberada, por `major`. El commit de versión se
integra en `main` antes de crear el tag, por lo que el pipeline puede comprobar
su ascendencia sin ambigüedad.

## Hotfix y rollback

Un hotfix nace desde `main` usando `hotfix/<tema>`, pasa por pull request y se
publica con el siguiente incremento `PATCH`. No se salta la validación ni se
hace push directo a `main`.

Para revertir una publicación fallida se redespliega el último tag estable que
funcionaba. No se borra, fuerza ni mueve el tag defectuoso: conserva la
trazabilidad del incidente y evita que dos artefactos compartan una versión.

## Criterios de aceptación

- Una rama nueva puede clasificarse por su prefijo y tiene un único destino:
  `main`.
- No existe una rama de release permanente ni un despliegue desde una rama.
- Cada producción se puede identificar por un único tag `vX.Y.Z`, commit SHA y
  valor coincidente de `package.json`.
- Un PR fallido no puede integrarse cuando los checks requeridos estén activos.
- Un tag inválido, ajeno a `main` o con versión inconsistente no se despliega.
- Un rollback reutiliza un tag estable existente sin reescribir el historial.

## Plan de implementación posterior

1. Configurar protección de `main` y checks requeridos en GitHub.
2. Añadir un workflow de validación para pull requests.
3. Añadir un workflow de release activado exclusivamente por tags estables.
4. Configurar el secreto y el paso concreto de despliegue del proveedor elegido.
5. Probar una publicación controlada de `PATCH` y un rollback por redespliegue.
