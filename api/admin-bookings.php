<?php
// Public/api/admin-bookings.php: Devuelve todas las reservas en JSON para el panel admin
header('Content-Type: application/json');

$dataFile = __DIR__ . '/data/bookings.json';

if (!file_exists($dataFile)) {
    echo json_encode(['success' => true, 'bookings' => []]);
    exit;
}

$bookings = json_decode(file_get_contents($dataFile), true);
if (!is_array($bookings)) $bookings = [];

// Ordenar por fecha de creación (created_at) en orden descendente
// Las citas más recientes aparecen primero
usort($bookings, function($a, $b) {
    $timeA = isset($a['created_at']) ? strtotime($a['created_at']) : 0;
    $timeB = isset($b['created_at']) ? strtotime($b['created_at']) : 0;
    return $timeB - $timeA; // Orden descendente: más reciente primero
});

echo json_encode(['success' => true, 'bookings' => $bookings]);
exit;
?>
