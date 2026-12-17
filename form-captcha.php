<?php
declare(strict_types=1);
// Issues a one-time, server-validated math captcha for TownHall promo forms.
$secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>$secure,'httponly'=>true,'samesite'=>'Lax']);
session_start();
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
if (!isset($_SESSION['captchas']) || !is_array($_SESSION['captchas'])) $_SESSION['captchas'] = [];
$now = time();
foreach ($_SESSION['captchas'] as $k=>$v) if (($v['expires'] ?? 0) < $now) unset($_SESSION['captchas'][$k]);
if (count($_SESSION['captchas']) > 20) array_shift($_SESSION['captchas']);
$a = random_int(2, 12); $b = random_int(2, 12);
if (random_int(0,1) === 1) { $op='+'; $answer=$a+$b; }
else { if ($b>$a) [$a,$b]=[$b,$a]; $op='-'; $answer=$a-$b; }
$token = bin2hex(random_bytes(24));
$_SESSION['captchas'][$token] = ['answer_hash'=>hash('sha256',(string)$answer),'expires'=>$now+900,'attempts'=>0];
echo json_encode(['token'=>$token,'question'=>"What is $a $op $b?"]);
