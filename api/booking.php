<?php
require __DIR__ . '/PHPMailer/src/PHPMailer.php';
require __DIR__ . '/PHPMailer/src/SMTP.php';
require __DIR__ . '/PHPMailer/src/Exception.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;
// Public/api/booking.php: Procesa reservas desde fetch (JSON) y responde JSON
header('Content-Type: application/json');
// Evitar mostrar errores PHP como HTML
ini_set('display_errors', 0);
ini_set('display_startup_errors', 0);
set_exception_handler(function($e) {
    http_response_code(500);
    $msg = 'EXCEPTION: ' . $e->getMessage() . "\n" . $e->getFile() . ':' . $e->getLine();
    error_log($msg);
    echo json_encode(['success' => false, 'message' => $msg]);
    exit;
});
set_error_handler(function($errno, $errstr, $errfile, $errline) {
    http_response_code(500);
    $msg = "ERROR [$errno] $errstr en $errfile:$errline";
    error_log($msg);
    echo json_encode(['success' => false, 'message' => $msg]);
    exit;
});

$dataFile = __DIR__ . '/data/bookings.json';

$adminEmail = 'admin@zayas4ka.com';
$fromEmail = 'no-reply@zayas4ka.com';

function clean($data) {
    return htmlspecialchars(stripslashes(trim($data)));
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input) {
        echo json_encode(['success' => false, 'message' => 'Datos inválidos']);
        exit;
    }
    $name = clean($input['clientName'] ?? '');
    $email = clean($input['clientEmail'] ?? '');
    $phone = clean($input['clientPhone'] ?? '');
    $instagram = clean($input['clientInstagram'] ?? '');
    $service = clean($input['service'] ?? '');
    $date = clean($input['date'] ?? '');
    $time = clean($input['time'] ?? '');
    $address = clean($input['housecallAddress'] ?? '');

    // Permitir reservas manuales del admin solo con nombre, servicio, fecha y hora
    $isManual = !empty($input['isManualEntry']);
    if (!$name || !$date || !$time || !$service) {
        echo json_encode(['success' => false, 'message' => 'Faltan datos requeridos']);
        exit;
    }
    if (!$email && !$isManual) {
        echo json_encode(['success' => false, 'message' => 'Falta el email']);
        exit;
    }


    // Validar que la hora y los siguientes 45 minutos estén libres
    if (!file_exists($dataFile)) {
        $ok = @file_put_contents($dataFile, json_encode([]));
        if ($ok === false) {
            $msg = "No se pudo crear el archivo de reservas: $dataFile";
            error_log($msg);
            echo json_encode(['success' => false, 'message' => $msg]);
            exit;
        }
    }
    $bookingsRaw = @file_get_contents($dataFile);
    if ($bookingsRaw === false) {
        $msg = "No se pudo leer el archivo de reservas: $dataFile";
        error_log($msg);
        echo json_encode(['success' => false, 'message' => $msg]);
        exit;
    }
    $bookings = json_decode($bookingsRaw, true);
    if (!is_array($bookings)) $bookings = [];

    // Generar el rango de horas a bloquear (ej: 14:15, 14:30, 14:45, 15:00)
    $blocked = [];
    list($h, $m) = explode(':', $time);
    $h = (int)$h; $m = (int)$m;
    for ($i = 0; $i < 4; $i++) {
        $dt = mktime($h, $m + $i * 15, 0, 1, 1, 2000);
        $blocked[] = date('H:i', $dt);
    }

    // Revisar si alguna hora del rango ya está reservada
    foreach ($bookings as $b) {
        if (($b['date'] ?? '') === $date) {
            $bt = $b['time'] ?? '';
            // Generar rango bloqueado de la cita existente
            if ($bt) {
                list($bh, $bm) = explode(':', $bt);
                $bh = (int)$bh; $bm = (int)$bm;
                for ($i = 0; $i < 4; $i++) {
                    $dt2 = mktime($bh, $bm + $i * 15, 0, 1, 1, 2000);
                    $blockedExist[] = date('H:i', $dt2);
                }
            }
        }
    }
    // Si alguna hora del rango está en las ya reservadas, rechazar
    $blockedExist = $blockedExist ?? [];
    foreach ($blocked as $bhr) {
        if (in_array($bhr, $blockedExist)) {
            echo json_encode(['success' => false, 'message' => 'La hora seleccionada ya está ocupada. Elige otra.']);
            exit;
        }
    }


    // Formatear hora a 12h (ej: 1:00pm)
    function to12h($hora) {
        $h = (int)substr($hora, 0, 2);
        $m = substr($hora, 3, 2);
        $ampm = $h >= 12 ? 'pm' : 'am';
        $h12 = $h % 12;
        if ($h12 == 0) $h12 = 12;
        return sprintf("%d:%s%s", $h12, $m, $ampm);
    }
    $hora12 = to12h($time);


    // Email usuario (HTML)
    $subject = 'Confirmación de Reserva - Zayas4ka';
    // Definir precios por servicio
    $precios = [
        'Corte' => '$40',
        'Barba' => '$40',
        'Combo' => '$50',
        'HouseCall' => '$100'
    ];
    $precio = $precios[$service] ?? '-';
    $duracion = '60 minutos';
    $message = "<html><body style='font-family:Montserrat,Arial,sans-serif;background:#f5f3ff;padding:0;margin:0;'>"
        . "<div style='max-width:520px;margin:0 auto;background:#fff;border-radius:18px;box-shadow:0 4px 24px #7C3AED22;padding:32px 24px 24px 24px;'>"
        . "<div style='text-align:center;'><img src='https://zayas4k.com/img/zayas4k.png' alt='Logo Zayas4ka Barber' style='max-width:120px;margin-bottom:18px;border-radius:16px;box-shadow:0 2px 8px #7C3AED33;background:#fff;'></div>"
        . "<h2 style='color:#7C3AED;margin-bottom:8px;'>¡Reserva Confirmada!</h2>"
        . "<p style='font-size:1.1em;color:#222;margin-bottom:18px;'>Estimado/a <b>$name</b>,<br>"
        . "Gracias por reservar en <b>Zayas4ka</b>. Tu cita ha sido registrada exitosamente. A continuación, los detalles de tu reserva:</p>"
        . "<table style='width:100%;margin:18px 0 24px 0;font-size:1em;color:#222;border-collapse:collapse;'>"
        . "<tr><td style='font-weight:bold;color:#7C3AED;padding:6px 8px;'>Servicio:</td><td style='padding:6px 8px;'>$service</td></tr>"
        . "<tr><td style='font-weight:bold;color:#7C3AED;padding:6px 8px;'>Fecha:</td><td style='padding:6px 8px;'>$date</td></tr>"
        . "<tr><td style='font-weight:bold;color:#7C3AED;padding:6px 8px;'>Hora:</td><td style='padding:6px 8px;'>$hora12</td></tr>"
        . "<tr><td style='font-weight:bold;color:#7C3AED;padding:6px 8px;'>Duración:</td><td style='padding:6px 8px;'>$duracion</td></tr>"
        . "<tr><td style='font-weight:bold;color:#7C3AED;padding:6px 8px;'>Precio:</td><td style='padding:6px 8px;'>$precio</td></tr>"
        . ($address ? "<tr><td style='font-weight:bold;color:#7C3AED;padding:6px 8px;'>Dirección:</td><td style='padding:6px 8px;'>$address</td></tr>" : "")
        . "</table>"
        . "<p style='font-size:0.95em;color:#888;'>Este mensaje es automático. Si no realizaste esta reserva, ignora este correo.</p>"
        . "</div>"
        . "</body></html>";

    // Email admin (HTML)
    $adminMsg = "<html><body style='font-family:Montserrat,Arial,sans-serif;background:#f5f3ff;padding:0;margin:0;'>"
        . "<div style='max-width:520px;margin:0 auto;background:#fff;border-radius:18px;box-shadow:0 4px 24px #7C3AED22;padding:32px 24px 24px 24px;'>"
        . "<div style='text-align:center;'><img src='https://zayas4k.com/img/zayas4k.png' alt='Zayas4ka Barber' style='max-width:120px;margin-bottom:18px;border-radius:16px;box-shadow:0 2px 8px #7C3AED33;'></div>"
        . "<h2 style='color:#7C3AED;margin-bottom:8px;'>Nueva Reserva Recibida</h2>"
        . "<table style='width:100%;margin:18px 0 24px 0;font-size:1em;color:#222;'>"
        . "<tr><td style='font-weight:bold;color:#7C3AED;'>Nombre:</td><td>$name</td></tr>"
        . "<tr><td style='font-weight:bold;color:#7C3AED;'>Email:</td><td>$email</td></tr>"
        . "<tr><td style='font-weight:bold;color:#7C3AED;'>Teléfono:</td><td>$phone</td></tr>"
        . ($instagram ? "<tr><td style='font-weight:bold;color:#7C3AED;'>Instagram:</td><td>$instagram</td></tr>" : "")
        . "<tr><td style='font-weight:bold;color:#7C3AED;'>Servicio:</td><td>$service</td></tr>"
        . "<tr><td style='font-weight:bold;color:#7C3AED;'>Fecha:</td><td>$date</td></tr>"
        . "<tr><td style='font-weight:bold;color:#7C3AED;'>Hora:</td><td>$time</td></tr>"
        . ($address ? "<tr><td style='font-weight:bold;color:#7C3AED;'>Dirección:</td><td>$address</td></tr>" : "")
        . "</table>"
        . "<hr style='border:none;border-top:1px solid #eee;margin:24px 0;'>"
        . "<p style='font-size:0.95em;color:#888;'>Este mensaje es automático. No respondas a este correo.</p>"
        . "</div>"
        . "</body></html>";

    // Configuración de PHPMailer para enviar emails
    try {
        $mail = new PHPMailer(true);
        
        // Configuración del servidor SMTP
        $mail->isSMTP();
        $mail->Host = 'mail.zayas4ka.com'; // Servidor SMTP del hosting
        $mail->SMTPAuth = true;
        $mail->Username = 'no-reply@zayas4ka.com'; // Email del hosting
        $mail->Password = 'zayas787'; // Contraseña del email
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port = 587;
        $mail->CharSet = 'UTF-8';
        
        // Configuración para evitar spam
        $mail->setFrom($fromEmail, 'Zayas4ka Barber');
        $mail->addReplyTo($fromEmail, 'Zayas4ka Barber');
        
        // Headers adicionales para evitar spam
        $mail->XMailer = ' '; // Ocultar X-Mailer
        $mail->addCustomHeader('X-Priority', '3');
        $mail->addCustomHeader('X-MSMail-Priority', 'Normal');
        $mail->addCustomHeader('Importance', 'Normal');
        
        // Enviar al usuario (solo si no es manual)
        if (!$isManual && $email) {
            $mail->addAddress($email, $name);
            $mail->isHTML(true);
            $mail->Subject = $subject;
            $mail->Body = $message;
            $mail->AltBody = strip_tags($message); // Versión texto plano
            $mail->send();
            $mail->clearAddresses();
        }
        
        // Enviar copia al admin
        $mail->addAddress($adminEmail, 'Admin Zayas4ka');
        $mail->isHTML(true);
        $mail->Subject = 'Nueva Reserva - Zayas4ka';
        $mail->Body = $adminMsg;
        $mail->AltBody = strip_tags($adminMsg);
        $mail->send();
        
    } catch (Exception $e) {
        // Log del error pero no fallar la reserva
        error_log("Error enviando email: {$mail->ErrorInfo}");
    }

    // Si todo salió bien, guardar la cita
    $booking = [
        'name' => $name,
        'email' => $email,
        'phone' => $phone,
        'instagram' => $instagram,
        'service' => $service,
        'date' => $date,
        'time' => $time,
        'address' => $address,
        'created_at' => date('Y-m-d H:i:s')
    ];
    $bookings[] = $booking;
    $ok = @file_put_contents($dataFile, json_encode($bookings, JSON_PRETTY_PRINT));
    if ($ok === false) {
        $msg = "No se pudo guardar la reserva en $dataFile";
        error_log($msg);
        echo json_encode(['success' => false, 'message' => $msg]);
        exit;
    }

    echo json_encode(['success' => true]);
    exit;
}
echo json_encode(['success' => false, 'message' => 'Método no permitido']);
exit;
?>
