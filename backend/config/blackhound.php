<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Notificaciones y recordatorios
    |--------------------------------------------------------------------------
    |
    | El sistema puede enviar por email (Gmail u otro SMTP) o por WhatsApp.
    | El canal por defecto es configurable; si el cliente no tiene el dato
    | necesario se usa el otro canal disponible.
    |
    */

    'recordatorio_horas_antes' => 24,

    'notificacion_canal_default' => env('NOTIFICACION_CANAL_DEFAULT', 'email'),

    'notificacion_intentos_max' => (int) env('NOTIFICACION_INTENTOS_MAX', 6),

    'notificacion_reintento_minutos' => (int) env('NOTIFICACION_REINTENTO_MINUTOS', 5),

    'notificacion_costos' => [
        'email' => (float) env('NOTIFICACION_COSTO_EMAIL', 0),
        'whatsapp' => (float) env('NOTIFICACION_COSTO_WHATSAPP', 0.05),
    ],

    'whatsapp' => [
        'driver' => env('WHATSAPP_DRIVER', 'log'),
        'endpoint' => env('WHATSAPP_ENDPOINT'),
        'token' => env('WHATSAPP_TOKEN'),
        'from' => env('WHATSAPP_FROM'),
        'phone_number_id' => env('WHATSAPP_PHONE_NUMBER_ID'),
        'api_version' => env('WHATSAPP_API_VERSION', 'v23.0'),
        'default_country_code' => env('WHATSAPP_DEFAULT_COUNTRY_CODE', '591'),
        'templates' => [
            'confirmacion' => env('WHATSAPP_TEMPLATE_CONFIRMACION', ''),
            'idioma' => env('WHATSAPP_TEMPLATE_IDIOMA', 'es'),
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Reserva publica con verificacion
    |--------------------------------------------------------------------------
    |
    | Minutos de vigencia del enlace de confirmacion y horas minimas para
    | que un cliente cancele o reprograme su cita.
    |
    */

    'frontend_url' => env('FRONTEND_URL', 'http://127.0.0.1:5173'),

    'reserva_verificacion_minutos' => 30,

    'cuenta_token_horas' => 24,

    'cancelacion_horas_minimas' => 2,

    'reprogramacion_horas_minimas' => 2,

    /*
    |--------------------------------------------------------------------------
    | Comisiones
    |--------------------------------------------------------------------------
    |
    | Porcentaje del servicio que corresponde al barbero. El resto se
    | registra como ingreso de la barberia. Un servicio puede sobrescribir
    | este valor con su campo porcentaje_comision.
    |
    */

    'comision_barbero_porcentaje' => (float) env('COMISION_BARBERO_PORCENTAJE', 85),

    'qr_vigencia_minutos' => (int) env('QR_VIGENCIA_MINUTOS', 15),

];
