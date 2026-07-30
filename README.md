# Sistema Punto de Venta (POS)

Sistema básico de Punto de Venta con interfaz web y base de datos SQLite.

## Características

- ✅ **Punto de Venta (POS)**: Interfaz para realizar ventas
- ✅ **Gestión de Productos**: Agregar, editar y eliminar productos
- ✅ **Inventario**: Control de stock en tiempo real
- ✅ **Historial de Ventas**: Registro completo de todas las transacciones
- ✅ **Dashboard**: Estadísticas y métricas del negocio
- ✅ **Multi-método de Pago**: Efectivo, tarjeta, transferencia

## Estructura del Proyecto

```
/workspace
├── backend/
│   └── server.js      # Servidor Express + API
├── frontend/
│   └── index.html     # Interfaz web del POS
├── database.sqlite    # Base de datos SQLite (auto-generada)
├── package.json       # Dependencias del proyecto
└── README.md          # Este archivo
```

## Instalación

```bash
# Instalar dependencias
npm install

# Iniciar el servidor
npm start
```

## Uso

1. Abre tu navegador en `http://localhost:3001`
2. La aplicación tiene 4 secciones principales:
   - **Venta**: Interfaz POS para procesar ventas
   - **Productos**: Gestión de inventario
   - **Ventas**: Historial de transacciones
   - **Dashboard**: Estadísticas del negocio

## API Endpoints

### Productos
- `GET /api/products` - Listar productos
- `POST /api/products` - Crear producto
- `PUT /api/products/:id` - Actualizar producto
- `DELETE /api/products/:id` - Eliminar producto

### Ventas
- `GET /api/sales` - Listar ventas
- `POST /api/sales` - Registrar venta
- `GET /api/sales/:id` - Ver detalle de venta

### Dashboard
- `GET /api/dashboard` - Obtener estadísticas

## Tecnologías

- **Backend**: Node.js + Express
- **Base de Datos**: SQLite (better-sqlite3)
- **Frontend**: HTML5 + CSS3 + JavaScript Vanilla

## Puerto del Servidor

El servidor corre en `http://localhost:3001` por defecto.
