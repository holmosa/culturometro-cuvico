# Culturómetro CUVICO

Encuesta de cultura por QR para los integrantes de cada organización, más un **Panel del Inspirador** para:
- abrir y cerrar la encuesta;
- seguir la participación en vivo;
- ver los resultados;
- descargar el reporte en PDF;
- comparar contra la Referencia CUVICO.

Es una app independiente del Valorómetro: tiene su propio sitio, su propia clave y sus propios datos.

---

## 1. Publicar por primera vez (paso a paso)

### A. Subir los archivos a GitHub
1. Descomprime `culturometro-cuvico.zip` en tu computadora. Vas a ver las carpetas `public`, `netlify` y `tools`, y los archivos `netlify.toml`, `package.json`, `package-lock.json`, `README.md` y `.gitignore`.
2. Entra a https://github.com/new.
   - **Repository name:** `culturometro-cuvico`
   - Marca **Private**.
   - No marques "Add a README".
   - Pulsa **Create repository**.
3. En la página del repositorio vacío, haz clic en el enlace **"uploading an existing file"**.
4. Abre la carpeta descomprimida, selecciona **todo su contenido** (no la carpeta en sí) y arrástralo a la página de GitHub.
   - En Mac, para ver `.gitignore`, pulsa `Cmd + Shift + .` en el Finder. Si no lo subes, no pasa nada.
5. Espera a que terminen de subir todos los archivos y pulsa **Commit changes**.
6. Comprueba que en la raíz del repositorio se vean `netlify.toml` y la carpeta `public`. Si ves una sola carpeta llamada `culturometro-cuvico`, subiste la carpeta en vez de su contenido: bórrala y repite el paso 4.

### B. Conectar con Netlify
1. Entra a https://app.netlify.com con tu cuenta (la misma del Valorómetro).
2. Pulsa **Add new project → Import an existing project → GitHub**.
3. Elige el repositorio `culturometro-cuvico`. Si no aparece, pulsa *Configure the Netlify app on GitHub* y dale acceso a ese repositorio.
4. En la pantalla de configuración **no cambies nada**: Netlify lee todo de `netlify.toml`. Pulsa **Deploy**.
5. Espera 1 o 2 minutos hasta que el *deploy* diga **Published**.
6. Ve a **Project configuration → General → Project details → Change project name** y escribe `culturometro-cuvico`. El sitio queda en **https://culturometro-cuvico.netlify.app**.
7. Opcional: en **Project configuration → General**, desactiva la insignia "Powered by Netlify" si aparece sobre el panel.

### C. Primer ingreso
1. Abre **https://culturometro-cuvico.netlify.app/panel**.
2. La primera vez, el panel pide **crear la clave**: escríbela dos veces y pulsa *Crear clave e ingresar*. No hace falta configurar variables en Netlify.
3. Pulsa **Crear organización de prueba** para practicar con 60 respuestas simuladas. Esa organización nunca entra en la Referencia CUVICO.

**Si alguien olvida la clave:** en Netlify, entra a *Project configuration → Environment variables → Add a variable*, crea la variable `CULTUROMETRO_CLAVE` (escrita exactamente así) con una clave nueva en *Value*, y vuelve a publicar en *Deploys → Trigger deploy → Deploy project*. Esa clave funciona como llave de rescate: entra con ella, crea una clave nueva desde *Cambiar clave* y después borra la variable.

## 2. Actualizar la app más adelante

Cuando recibas un zip nuevo:
1. En GitHub, abre el repositorio y pulsa **Add file → Upload files**.
2. Arrastra el contenido de la carpeta nueva. GitHub reemplaza los archivos con el mismo nombre.
3. Pulsa **Commit changes**. Netlify publica solo en 1 o 2 minutos.

Sube todo en un solo *commit*: cada *commit* consume créditos de Netlify. Los datos (organizaciones y respuestas) no se tocan al actualizar.

## 3. Uso con un cliente

1. **+ Nueva organización:** carga el nombre, las áreas (una por línea), el total de integrantes, el período, el saludo y el logo, y elige si incluye el bloque de Propósito y si entra en la Referencia CUVICO.
2. **Participación y QR:** descarga el QR para proyectar o copia el enlace (`/?e=CODIGO`).
3. **Abrir encuesta** al lanzar y **Cerrar encuesta** al terminar.
4. **Resultados:** abren en el **Tablero**, con lo más importante en una vista 16:9 y el resumen "Lo que muestran los datos". El detalle se recorre por temas: Recomendación, Pilares, Señales, Ítems, Culturas que nos habitan, Valores y "Una cosa a cambiar". Cada gráfico se descarga en PNG.
5. **Descargar reporte PDF:** genera el reporte completo en el navegador, respetando el filtro aplicado.
6. **Descargar Excel:** todas las tablas, más las respuestas.
7. **Exportar para informe:** un archivo `.json` con todos los resultados calculados, para preparar el informe con Claude junto con los cafés y talleres.

## 4. Referencia CUVICO

En el panel, *Organizaciones → Referencia CUVICO* muestra el promedio entre organizaciones.
- **Quién entra:** cada organización real con 10 respuestas o más, medida con la misma versión del instrumento.
- **Cómo se promedia:** cada organización pesa lo mismo.
- **Inclusión:** cualquier organización se puede excluir desmarcando la casilla.
- **Comparación por empresa:** en la vista *Pilares* y en el reporte PDF de cada empresa aparece "Frente a la Referencia CUVICO" cuando hay al menos 5 otras organizaciones que cumplen esas condiciones. Nunca se muestran nombres.

## 5. El instrumento (versión 3.0)

- **Datos del integrante:** área, tiempo en la compañía y edad.
- **Pilares** (escala de 1 a 7):
  - Claridad del Liderazgo (6 ítems)
  - Claridad del Ambiente (5)
  - Prácticas de Desarrollo (5)
  - Claridad de Estructuras (6)
  - Deleite del Cliente (5)
  - Propósito y Coherencia (4, opcional)
- **Las culturas que nos habitan:** 6 ítems, uno por cultura (del bombero, del atajo, del "todos hacemos de todo", del "no fue mi área", del "sí a todo" y del esfuerzo invisible), repartidos dentro de los pilares.
- **eNPS:** lugar de trabajo y productos o soluciones, de 0 a 10.
- **Valores:** 3 que se viven y 3 que hacen falta, elegidos de una lista base más los valores propios de cada empresa.
- **Pregunta abierta y opcional:** "Si pudieras cambiar una sola cosa en los próximos 90 días…"

Los textos y las reglas están en `public/js/instrumento.js`. Si se cambia un ítem, hay que subir `VERSION`.

### Fórmulas

| Cálculo | Fórmula |
|---|---|
| Porcentaje de un ítem | promedio (1 a 7) ÷ 7 × 100. Sobre 10: promedio ÷ 7 × 10 |
| Pilar | promedio de sus ítems |
| Índice general | promedio de los 5 pilares, sin Propósito (criterio CUVICO, medida principal) |
| Zonas | Fortaleza ≥ 85% · Zona media 58% a 84,9% · Riesgo < 58% |
| Ítems de las culturas que nos habitan | en su pilar puntúan invertido (8 − respuesta); en pantalla se muestra el % que reconoce la situación (5 a 7) |
| Intensidad de cada cultura | (promedio − 1) ÷ 6 × 100; puede estar operando desde 50 |
| Respuestas favorables | % de respuestas 5 a 7; es un apoyo para explicar y no tiene zonas propias |
| eNPS | % promotores (9 y 10) − % detractores (0 a 6) |
| Anonimato | no se muestran grupos con menos de 5 respuestas |

## 6. Probar en una computadora (opcional)

```
npm install
npm run dev
```

Abre `http://localhost:8888/panel`. Los datos locales se guardan en `tools/.datos.json`.
