# Cotizador Pletech: cómo calcula los presupuestos

Documento de trabajo, diciembre 2026.
Los valores marcados **(pendiente)** todavía hay que confirmarlos.

---

## 1. Cálculo de cada pieza

Para cada pieza se usan los datos que carga el vendedor: material, variante (solo inoxidable: 304 o 430), espesor, alto, ancho, cantidad, servicio, origen del material, pintura y medidas en metros.

| Paso | Fórmula |
|---|---|
| Área | alto (m) × ancho (m) |
| Peso por unidad | área × kg/m² del material y espesor |
| Costo de servicio | peso por unidad × precio por kg (según material, variante, servicio y origen) |
| Pintura | ver tabla de pintura abajo |
| Publicidad | 10 % del costo de servicio |
| Embalaje | área × $750/m² |
| **Costo base** | servicio + pintura + publicidad + embalaje |
| **Precio unitario** | costo base × 1,20 (margen 20 %), con mínimo por pieza |
| **Subtotal de la pieza** | precio unitario × cantidad |

**Pintura**

| Tipo | Cálculo |
|---|---|
| Chapa cruda (sin pintura) | 0 |
| Electrostática | área × 2 caras × $30.000/m² por cara |
| Antióxido / soplete | área × $22.000/m² **(pendiente: confirmar si cobra 1 o 2 caras)** |

**Mínimo por pieza:** $1.500 **(pendiente: confirmar si sigue vigente)**. Con los precios actuales nunca se activa.

### Ejemplos verificados

| Pieza | Peso | Servicio | Publicidad | Embalaje | Costo base | Precio unitario |
|---|---|---|---|---|---|---|
| Chapa laminada 1,25 mm, 100 × 100 cm, corte láser | 9,90 kg | $64.350 | $6.435 | $750 | $71.535 | **$85.842** |
| Aluminio 1,25 mm, 100 × 60 cm, corte láser | 2,03 kg | $19.266 | $1.927 | $450 | $21.643 | **$25.971** |

---

## 2. Palet y embalaje especial

Se cobra **un palet por presupuesto**, no por pieza.

- **Cuándo se activa:** si el lado mayor de alguna pieza supera **150 cm**, o si el vendedor marca la casilla "Requiere palet".
- **Costo del palet:** costo del palet + (minutos de armado ÷ 60 × costo por hora) + material de embalaje. Después se aplica el margen del palet, que hoy es 0 %.
- **Valores cargados:** todos están en **0 (pendiente)**. Los completan los admins desde el panel.
- **Advertencia:** si el peso total del presupuesto supera **1.000 kg**, el cotizador muestra un aviso "Palet no suficiente: revisar con producción". El presupuesto se puede guardar igual.
- **En el presupuesto impreso:** aparece como línea propia, "Palet y embalaje especial". Se suma al neto, así que también lleva IVA.

---

## 3. Totales del presupuesto

El orden de cálculo es el mismo que el cotizador original:

1. **Subtotal de piezas** = suma de los subtotales de cada pieza.
2. **Neto** = subtotal de piezas + palet (si corresponde).
3. **Descuento** (en $ o en %) se resta del neto, **antes del IVA**.
4. **IVA** = (neto − descuento) × tasa del presupuesto: 21 %, 10,5 % o sin IVA. Se elige por presupuesto.
5. **Envío** = tarifa elegida (ver sección 4), que se puede modificar a mano.
6. **Ajuste** (en $ o en %) se aplica sobre IVA + envío. Un valor negativo resta y uno positivo suma.
7. **Total final** = neto − descuento + IVA + envío + ajuste.

El medio de pago (transferencia, efectivo, tarjeta o link) **no cambia el precio**. Solo cambia el texto del presupuesto.

Los descuentos, ajustes y envío se recalculan al instante sobre el total, sin tocar los precios unitarios de las piezas.

---

## 4. Envío

Hoy el envío es un valor fijo elegido de una lista:

| Tarifa | Monto |
|---|---|
| Andreani a domicilio | $13.658 |
| Andreani a sucursal | $11.258 |
| Correo Argentino a domicilio | $12.558 |
| Retiro en fábrica | $0 |

**Limitación:** no se calcula según código postal, peso ni volumen. Si el envío real es distinto, el vendedor lo corrige a mano. Calcularlo de forma automática requiere consultar las tarifas de Tienda Nube o de cada correo, y eso queda para más adelante.

---

## 5. Precios de referencia por kg

Precios en pesos por kilo. **Pletech aporta material** / **Cliente aporta material**.

| Material | Corte láser | Corte y plegado | Solo plegado |
|---|---|---|---|
| Chapa laminada | 6.500 / 4.000 | 9.000 / 6.500 | 2.500 / 2.500 |
| Chapa galvanizada | 8.500 / 4.000 | **7.500 (pendiente) / 6.500** | 2.500 / 2.500 |
| Acero inoxidable 304 | 15.000 / 4.000 | 17.500 / 6.500 | 2.500 / 2.500 |
| Acero inoxidable 430 | 13.000 / 4.000 | 15.500 / 6.500 | 2.500 / 2.500 |
| Aluminio | 9.500 / 8.500 | 11.500 / 11.500 | 2.500 / 2.500 |
| Chapa semilla de melón | **7.500 / 6.000 (pendiente)** | **10.000 / 8.500 (pendiente)** | 2.500 / 2.500 |

**Pendientes de confirmar:**

- **Galvanizada, corte y plegado:** el valor cargado es menor que el de corte solo, lo que parece un error. Probablemente debería ser 11.000.
- **Semilla de melón:** todos sus precios están en revisión, y el original cobra $10.000/kg con corte láser, no los $7.500 cargados.

---

## 6. Pesos por espesor

Los pesos completos (kg/m²) de cada material y calibre están en la base. Ejemplos de chapa laminada:

| Calibre | Espesor | kg/m² |
|---|---|---|
| 24 | 0,56 mm | 4,35 |
| 20 | 0,90 mm | 7,12 |
| 18 | 1,25 mm | 9,90 |
| 16 | 1,60 mm | 12,60 |
| 14 | 2,00 mm | 15,84 |
| 12 | 2,50 mm | 19,80 |

**Pendiente:** el equivalente de calibre para la semilla de melón (N18, N16, etc.) no está confirmado.

---

## 7. Diferencias con el cotizador original

Estas son las diferencias que detectamos al cruzar el original con la tabla de precios. Conviene que las revise el jefe antes de usar el nuevo sistema:

1. **Margen en corte y plegado:** el original no aplica el 20 % en corte y plegado. El nuevo sí lo aplica a todos los servicios, como indica la tabla de costos. Un plegado de laminada de 100 × 60 cm pasa de $58.806 a $70.567.
2. **Embalaje:** en el original no aparece en el precio de la pieza, solo en el PDF. En el nuevo entra en el costo base, igual que la publicidad.
3. **Semilla de melón:** el original da valores que no salen de las tarifas cargadas. Está pendiente de revisión.
4. **IVA:** en el original se elige por pieza. En el nuevo se elige por presupuesto.
5. **Palet:** es nuevo. Antes no se cobraba.

---

## 8. Puntos a decidir

- Confirmar tarifas de galvanizada corte y plegado, y de semilla de melón.
- Confirmar si el antióxido cobra una o dos caras.
- Confirmar si el mínimo por pieza sigue en $1.500 o hay que actualizarlo.
- Cargar costos reales del palet: costo del palet, minutos de armado, costo por hora, material de embalaje y margen.
- Decidir si el envío se calcula automáticamente o se mantiene como tarifa fija.
- Confirmar si el margen del 20 % aplica también a corte y plegado, como dice la tabla de costos.
