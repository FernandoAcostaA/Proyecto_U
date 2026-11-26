<?php

namespace App\Support;

class TelefonoBolivia
{
    public const PREFIJO = '+591';

    public static function normalizar(?string $telefono): ?string
    {
        if ($telefono === null) {
            return null;
        }

        $digitos = preg_replace('/\D+/', '', $telefono) ?? '';

        if ($digitos === '') {
            return null;
        }

        if (str_starts_with($digitos, '00')) {
            $digitos = substr($digitos, 2);
        }

        if (strlen($digitos) === 11 && str_starts_with($digitos, '591')) {
            $digitos = substr($digitos, 3);
        }

        return $digitos;
    }

    public static function valido(?string $telefono): bool
    {
        $normalizado = self::normalizar($telefono);

        return $normalizado !== null && preg_match('/^[67]\d{7}$/', $normalizado) === 1;
    }

    public static function formatear(?string $telefono): ?string
    {
        $normalizado = self::normalizar($telefono);

        if ($normalizado === null || ! self::valido($normalizado)) {
            return $telefono;
        }

        return self::PREFIJO.' '.$normalizado;
    }

    public static function whatsapp(?string $telefono): ?string
    {
        $normalizado = self::normalizar($telefono);

        if ($normalizado === null || ! self::valido($normalizado)) {
            return null;
        }

        return '591'.$normalizado;
    }
}
