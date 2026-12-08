<?php
// Public/api/booked-times.php: Devuelve horas reservadas para una fecha
header('Content-Type: application/json');

$dataFile = __DIR__ . '/data/bookings.json';
$date = isset($_GET['date']) ? $_GET['date'] : '';
if (!$date) {
    echo json_encode(['success' => false, 'times' => []]);
    exit;
}
if (!file_exists($dataFile)) {
    echo json_encode(['success' => true, 'times' => []]);
    exit;
}
$bookings = json_decode(file_get_contents($dataFile), true);
if (!is_array($bookings)) $bookings = [];

$times = [];
foreach ($bookings as $b) {
    if (($b['date'] ?? '') === $date) {
        $times[] = $b['time'];
    }
}
echo json_encode(['success' => true, 'times' => $times]);
exit;
?>
