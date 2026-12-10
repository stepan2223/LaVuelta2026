<?php
//Declarar el uso estricto de tipos
declare(strict_types=1);
//Cargar controladorAdmin.php
require_once 'controladorAdmin.php';
//Crear instancia de la clase ControladorAdmin
$controlador = new ControladorAdmin();
//Invocar al metodo para obtener el contenido completo que se incorpora a <main> de Admin
$contenidoMain = $controlador->obtenerContenidoMain();
?>
<!DOCTYPE HTML>

<html lang="es">
<head>
    <!-- Datos que describen el documento -->
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Administración</title>

    <meta name="author" content="stepan maksymiuk" />
    <meta name="description" content="Documento ADMIN del proyecto LaVuelta2026" />

    <meta name="viewport" content="width=device-width, initial-scale=1.0" />

    <link rel="icon" href="../multimedia/favicon.png" type="image/png" />

    <!--Enlace a las hojas de estilo-->
    <link rel="stylesheet" type="text/css" href="../estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="../estilo/layout.css" />

    <!--Scripts del menú para móviles y del buscador-->
    <script src="../js/menu.js" defer></script>
    <script src="../js/buscador.js" defer></script>
</head>

<body>
    <header>
        <h1><a href="../index.html" title="Volver a la página principal">LaVuelta2026</a></h1>
        <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
        <nav>
            <a href="../index.html" title="Página principal de inicio">Inicio</a>
            <a href="../ciclista.html" title="Información detallada de los ciclistas">Ciclista</a>
            <a href="../equipo.html" title="Información sobre los equipos participantes">Equipo</a>
            <a href="../etapa.html" title="Detalles y recorrido de la etapa">Etapa</a>
            <a href="../meteorologia.html" title="Previsión meteorológica de la etapa">Meteorología</a>
            <a href="../clasificaciones.php" title="Clasificaciones generales y por categorías">Clasificaciones</a>
            <a href="../juegos.html" title="Sección de juegos interactivos">Juegos</a>
            <a href="../ayuda.html" title="Ayuda y accesibilidad del sitio web">Ayuda</a>
        </nav>
    </header>

    <!-- Herramientas -->
    <div>
        <search aria-label="Buscador">
            <label for="busqueda"><img src="../multimedia/buscador.png" alt="icono lupa" width="16" height="16" /></label>
            <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…" />
        </search>
        <a href="admin.php" title="Zona privada de administración de la base de datos" aria-current="page"><img src="../multimedia/admin.png" alt="icono admin" width="16" height="16" /> Admin</a>
    </div>

    <nav aria-label="migas">
        <ol>
            <li><a href="../index.html">Inicio</a></li>
            <li>|</li>
            <li>Admin</li>
        </ol>
    </nav>

    <main>
        <?= $contenidoMain ?>
    </main>

    <footer>
        <p>Stepan Maksymiuk</p>
        <address>
            <a href="mailto:UO309076@uniovi.es">UO309076@uniovi.es</a>
        </address>
    </footer>
</body>
</html>
