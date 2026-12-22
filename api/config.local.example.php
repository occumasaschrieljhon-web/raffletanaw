<?php
// LOCAL ONLY. Copy this file to config.local.php (same folder) and edit it.
// config.local.php is ignored by git, so your local password never reaches GitHub.
// On the server, add config.php next to api/ with the same keys.
return [
    'db_host' => 'fdb1029.awardspace.net',
    'db_name' => '4810097_raffletanaw',   // create this database in phpMyAdmin, then import database.sql
    'db_user' => '4810097_raffletanaw',
    'db_pass' => '',              // XAMPP default is empty
    // Sites that may call this API from a browser (the React app).
    'allowed_origins' => [
        'http://localhost:5173',
        'https://project-sigma-eight-58.vercel.app',
        'http://project-sigma-eight-58.atwebpages.com/',
    ],
];
