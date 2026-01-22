# MegaSoft - Casos de Prueba y Debug

## Descripción

Este documento contiene los casos de prueba proporcionados por MegaSoft para validar la integración del Payment Gateway.

## Casos de Prueba

### Compra Crédito

| #   | Descripción                                   | Tipo    | Datos de Prueba            | Monto     | Resultado            |
| --- | --------------------------------------------- | ------- | -------------------------- | --------- | -------------------- |
| 1   | Compra Crédito (Aprobada)                     | Crédito | # Tarjeta 5420070695259279 | 0.01      | ✅ Aprobada          |
| 2   | Compra Crédito (Negada, Fondos insuficientes) | Crédito | # Tarjeta 5420070695259279 | 10,100.51 | ❌ Negada            |
| 3   | Compra Crédito (Time Out)                     | Crédito | # Tarjeta 5420070695259279 | 33,500.01 | ⏱️ Timeout           |
| 4   | Pago Crédito Rechazada (PG inactivo)          | Crédito | URL inválida               | N/A       | ❌ Error de conexión |

**Nota Caso #4:** Para simular PG inactivo, usar una URL incorrecta en `MEGASOFT_BASE_URL`. El sistema debe mostrar: "Detectamos un problema en la plataforma bancaria, intente nuevamente"

### Verificación P2C

| #   | Descripción                                      | Tipo         | Datos de Prueba         | Monto     | Resultado   |
| --- | ------------------------------------------------ | ------------ | ----------------------- | --------- | ----------- |
| 5   | Verificación P2C (Aprobada)                      | Verificación | # Teléfono 0412-1234569 | 1,000.00  | ✅ Aprobada |
| 6   | Verificación P2C (Negada, No existe transacción) | Verificación | # Teléfono 0412-1234571 | 25,300.02 | ❌ Negada   |
| 7   | Verificación P2C (Negada, Referencia utilizada)  | Verificación | # Teléfono 0412-1234572 | 25,300.03 | ❌ Negada   |

### C2P (Cliente a Plataforma)

| #   | Descripción                           | Tipo | Datos de Prueba                                                                    | Monto      | Resultado   |
| --- | ------------------------------------- | ---- | ---------------------------------------------------------------------------------- | ---------- | ----------- |
| 8   | C2P (Rechazada - Time Out)            | C2P  | CI: Integrador, Telf.: Integrador, Cod o Ref: 12345678, Bco. comercio: Banco Plaza | 33,500.01  | ⏱️ Timeout  |
| 9   | C2P (Rechazada, Fondos Insuficientes) | C2P  | CI: Integrador, Telf.: Integrador, Cod o Ref: 12345678, Bco. comercio: Banco Plaza | 10,100.51  | ❌ Negada   |
| 10  | C2P (Aprobada)                        | C2P  | CI: Integrador, Telf.: Integrador, Cod o Ref: 12345678, Bco. comercio: Banco Plaza | 100,000.00 | ✅ Aprobada |

### Transferencia o Crédito Inmediato

| #   | Descripción                    | Tipo         | Datos de Prueba      | Monto     | Resultado    |
| --- | ------------------------------ | ------------ | -------------------- | --------- | ------------ |
| 11  | Pago Transferencia (Aprobada)  | Verif transf | 01051234567894568975 | 0.01      | ✅ Aprobada  |
| 12  | Pago Transferencia (Rechazada) | Verif transf | 01051234567894568975 | 33,500.01 | ❌ Rechazada |

### Verificación Zelle

| #   | Descripción                   | Tipo         | Datos de Prueba        | Monto      | Resultado   |
| --- | ----------------------------- | ------------ | ---------------------- | ---------- | ----------- |
| 13  | Verificación Zelle (Aprobada) | Verificación | Ci: 6721116 Chase Bank | 100,000.00 | ✅ Aprobada |
| 14  | Verificación Zelle (Timeout)  | Verificación | Ci: 6721116 Chase Bank | 33,500.01  | ⏱️ Timeout  |

### Criptomoneda

| #   | Descripción                    | Tipo         | Datos de Prueba | Monto        | Resultado   |
| --- | ------------------------------ | ------------ | --------------- | ------------ | ----------- |
| 15  | Compra Criptomoneda (Aprobada) | Criptomoneda | Bitcoin         | 4,000,000.00 | ✅ Aprobada |
| 16  | Compra Criptomoneda (Timeout)  | Criptomoneda | Bitcoin         | 33,500.01    | ⏱️ Timeout  |

### Débito Inmediato

| #   | Descripción                                       | Tipo   | Datos de Prueba               | Monto     | Resultado    |
| --- | ------------------------------------------------- | ------ | ----------------------------- | --------- | ------------ |
| 17  | Débito Inmediato (Aprobada)                       | Débito | #tarjeta 01051234567894568975 | 0.01      | ✅ Aprobada  |
| 18  | Débito Inmediato (Rechazada Fondos insuficientes) | Débito | #tarjeta 01051234567894568975 | 10,100.51 | ❌ Rechazada |
| 19  | Débito Inmediato (Time Out)                       | Débito | #tarjeta 01051234567894568975 | 33,500.01 | ⏱️ Timeout   |

### Pago Depósito

| #   | Descripción               | Tipo         | Datos de Prueba      | Monto     | Resultado    |
| --- | ------------------------- | ------------ | -------------------- | --------- | ------------ |
| 20  | Pago Depósito (Aprobada)  | Verificación | 01051234567894568975 | 0.01      | ✅ Aprobada  |
| 21  | Pago Depósito (Rechazada) | Verificación | 01051234567894568975 | 33,500.01 | ❌ Rechazada |

## Observaciones Importantes

1. **Validación del Merchant Server**: El autorizador propio del Merchant Server NO valida cédula, CVV, ni fecha de vencimiento asociado a las tarjetas y/o transacciones de prueba. Por lo tanto se puede usar cualquier valor que cumpla las características asociadas al dato.

2. **Montos Determinantes**: De acuerdo al monto enviado en cada transacción, algunas transacciones resultarán aprobadas y otras no. Los montos específicos determinan el resultado:
   - **0.01**: Generalmente aprobado
   - **10,100.51**: Fondos insuficientes
   - **33,500.01**: Timeout o rechazada
   - **100,000.00**: Aprobada
   - **4,000,000.00**: Aprobada (criptomoneda)

3. **Anulación de Transacciones**: La transacción de anulación solicita un número de secuencia. Ese número se obtiene:
   - Consultando la transacción aprobada en el módulo administrativo del Payment Gateway
   - Del voucher de la transacción aprobada que va a anular

4. **Manejo de Errores**: El sistema debe manejar correctamente:
   - **PG Inactivo**: Mostrar mensaje "Detectamos un problema en la plataforma bancaria, intente nuevamente"
   - **Timeout**: Mostrar mensaje apropiado sobre tiempo de espera excedido
   - **Fondos Insuficientes**: El mensaje viene del gateway de MegaSoft
   - **Referencia Duplicada**: El mensaje viene del gateway de MegaSoft

## Montos de Prueba por Resultado

| Resultado           | Montos                                     |
| ------------------- | ------------------------------------------ |
| ✅ Aprobada         | 0.01, 1,000.00, 100,000.00, 4,000,000.00   |
| ❌ Negada/Rechazada | 10,100.51, 25,300.02, 25,300.03, 33,500.01 |
| ⏱️ Timeout          | 33,500.01                                  |

## Implementación en el Backend

El backend ya maneja estos casos:

1. **Errores de Conexión (PG Inactivo)**: Detecta `ECONNREFUSED`, `ENOTFOUND`, `ETIMEDOUT` y muestra el mensaje apropiado
2. **Timeouts HTTP**: Detecta códigos 408, 504, 503 y muestra mensaje de timeout
3. **Otros Errores**: Propaga el mensaje de error de MegaSoft al frontend

El frontend debe mostrar estos mensajes al usuario de forma clara y permitir reintentar la transacción.
