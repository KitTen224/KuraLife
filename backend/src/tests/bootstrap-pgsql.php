<?php

$expected = [
    'APP_ENV' => 'testing',
    'DB_CONNECTION' => 'pgsql',
    'DB_DATABASE' => 'kuralife_test',
    'DB_URL' => '',
];

$actual = [];
foreach ($expected as $key => $expectedValue) {
    $actual[$key] = (string) ($_SERVER[$key] ?? $_ENV[$key] ?? getenv($key) ?: '');
}

if ($actual !== $expected) {
    fwrite(STDERR, "POSTGRES TEST PREFLIGHT FAILED\n".json_encode(['expected' => $expected, 'actual' => $actual], JSON_THROW_ON_ERROR)."\n");
    exit(1);
}

require dirname(__DIR__).'/vendor/autoload.php';
