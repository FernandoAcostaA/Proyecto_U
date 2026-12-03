<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $asunto }}</title>
</head>
<body style="margin:0;padding:0;background-color:#09090b;font-family:Arial,Helvetica,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
        {{ $asunto }}
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#09090b;padding:36px 14px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#111114;border:1px solid #2b2b33;border-radius:18px;overflow:hidden;">
                    <tr>
                        <td style="height:4px;background-color:#d8a84e;font-size:0;line-height:0;">&nbsp;</td>
                    </tr>

                    <tr>
                        <td style="padding:30px 32px 6px 32px;">
                            <div style="color:#d8a84e;font-size:13px;font-weight:700;letter-spacing:6px;">BLACKHOUND</div>
                            <div style="margin-top:7px;color:#92929f;font-size:10px;font-weight:700;letter-spacing:4px;">BARBER STUDIO</div>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding:18px 32px 0 32px;">
                            <div style="height:1px;background-color:#2b2b33;font-size:0;line-height:0;">&nbsp;</div>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding:28px 32px 8px 32px;">
                            @if ($esVerificacion && $cita && $verificacionUrl)
                                @php($inicio = $cita->fecha_hora_inicio)

                                <h1 style="margin:0;color:#f5efe3;font-size:27px;line-height:1.25;font-weight:700;">
                                    Confirma tu reserva
                                </h1>

                                <p style="margin:14px 0 0 0;color:#b9b9c3;font-size:15px;line-height:1.7;">
                                    Hola {{ $cita->cliente?->nombre ?? 'cliente' }}, tu reserva de
                                    <strong style="color:#f5efe3;">{{ $cita->servicio?->nombre ?? 'servicio' }}</strong>
                                    con
                                    <strong style="color:#f5efe3;">{{ $cita->empleado?->nombre ?? 'barbero' }}</strong>
                                    está casi lista. Confirma tu correo para activarla.
                                </p>

                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 4px 0;background-color:#18181d;border:1px solid #2b2b33;border-radius:12px;">
                                    <tr>
                                        <td style="padding:18px 20px 10px 20px;">
                                            <div style="color:#92929f;font-size:9px;font-weight:700;letter-spacing:2px;">SERVICIO</div>
                                            <div style="margin-top:5px;color:#f5efe3;font-size:15px;font-weight:700;">{{ $cita->servicio?->nombre ?? 'Servicio' }}</div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:0 20px;">
                                            <div style="height:1px;background-color:#2b2b33;font-size:0;line-height:0;">&nbsp;</div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:12px 20px 10px 20px;">
                                            <div style="color:#92929f;font-size:9px;font-weight:700;letter-spacing:2px;">BARBERO</div>
                                            <div style="margin-top:5px;color:#f5efe3;font-size:15px;font-weight:700;">{{ $cita->empleado?->nombre ?? 'Barbero' }}</div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:0 20px;">
                                            <div style="height:1px;background-color:#2b2b33;font-size:0;line-height:0;">&nbsp;</div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:12px 20px 18px 20px;">
                                            <div style="color:#92929f;font-size:9px;font-weight:700;letter-spacing:2px;">FECHA Y HORA</div>
                                            <div style="margin-top:5px;color:#f5efe3;font-size:15px;font-weight:700;">
                                                {{ $inicio?->format('d/m/Y') ?? '' }} · {{ $inicio?->format('H:i') ?? '' }}
                                            </div>
                                        </td>
                                    </tr>
                                </table>

                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:12px 0 4px 0;">
                                    <tr>
                                        <td>
                                            <a href="{{ $verificacionUrl }}" style="display:block;background-color:#d8a84e;border-radius:10px;color:#111114;font-size:13px;font-weight:700;letter-spacing:1.2px;padding:16px 20px;text-align:center;text-decoration:none;">
                                                CONFIRMAR RESERVA
                                            </a>
                                        </td>
                                    </tr>
                                </table>

                                <p style="margin:14px 0 0 0;color:#7f7f8a;font-size:11px;line-height:1.6;text-align:center;">
                                    Este enlace es de uso único y expira en {{ $verificacionExpiraMinutos }} minutos.
                                </p>
                            @elseif ($esRecordatorio && $cita)
                                @php($inicio = $cita->fecha_hora_inicio)
                                @php($precio = (float) ($cita->servicio?->precio ?? 0))

                                <h1 style="margin:0;color:#f5efe3;font-size:27px;line-height:1.25;font-weight:700;">
                                    Tu cita está cerca
                                </h1>

                                <p style="margin:14px 0 0 0;color:#b9b9c3;font-size:15px;line-height:1.7;">
                                    Hola {{ $cita->cliente?->nombre ?? 'cliente' }}, te recordamos que tu cita es el
                                    <strong style="color:#f5efe3;">{{ $inicio?->format('d/m/Y') ?? '' }}</strong>
                                    a las
                                    <strong style="color:#f5efe3;">{{ $inicio?->format('H:i') ?? '' }}</strong>.
                                    Te esperamos en Blackhound.
                                </p>

                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 4px 0;background-color:#18181d;border:1px solid #2b2b33;border-radius:12px;">
                                    <tr>
                                        <td style="padding:18px 20px 10px 20px;">
                                            <div style="color:#92929f;font-size:9px;font-weight:700;letter-spacing:2px;">SERVICIO</div>
                                            <div style="margin-top:5px;color:#f5efe3;font-size:15px;font-weight:700;">{{ $cita->servicio?->nombre ?? 'Servicio' }}</div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:0 20px;">
                                            <div style="height:1px;background-color:#2b2b33;font-size:0;line-height:0;">&nbsp;</div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:12px 20px 10px 20px;">
                                            <div style="color:#92929f;font-size:9px;font-weight:700;letter-spacing:2px;">BARBERO</div>
                                            <div style="margin-top:5px;color:#f5efe3;font-size:15px;font-weight:700;">{{ $cita->empleado?->nombre ?? 'Barbero' }}</div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:0 20px;">
                                            <div style="height:1px;background-color:#2b2b33;font-size:0;line-height:0;">&nbsp;</div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:12px 20px 10px 20px;">
                                            <div style="color:#92929f;font-size:9px;font-weight:700;letter-spacing:2px;">FECHA Y HORA</div>
                                            <div style="margin-top:5px;color:#f5efe3;font-size:15px;font-weight:700;">
                                                {{ $inicio?->format('d/m/Y') ?? '' }} · {{ $inicio?->format('H:i') ?? '' }}
                                            </div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:0 20px;">
                                            <div style="height:1px;background-color:#2b2b33;font-size:0;line-height:0;">&nbsp;</div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:12px 20px 18px 20px;">
                                            <div style="color:#92929f;font-size:9px;font-weight:700;letter-spacing:2px;">TOTAL</div>
                                            <div style="margin-top:5px;color:#f0cf8e;font-size:17px;font-weight:700;">Bs {{ number_format($precio, 2, '.', ',') }}</div>
                                        </td>
                                    </tr>
                                </table>

                                @if ($confirmarUrl && $cancelarUrl)
                                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:12px 0 4px 0;">
                                        <tr>
                                            <td style="padding-bottom:10px;">
                                                <a href="{{ $confirmarUrl }}" style="display:block;background-color:#d8a84e;border-radius:10px;color:#111114;font-size:13px;font-weight:700;letter-spacing:1.2px;padding:16px 20px;text-align:center;text-decoration:none;">
                                                    ACEPTAR CITA
                                                </a>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td>
                                                <a href="{{ $cancelarUrl }}" style="display:block;background-color:#18181d;border:1px solid #603535;border-radius:10px;color:#e16b6b;font-size:13px;font-weight:700;letter-spacing:1.2px;padding:15px 20px;text-align:center;text-decoration:none;">
                                                    CANCELAR CITA
                                                </a>
                                            </td>
                                        </tr>
                                    </table>

                                    <p style="margin:14px 0 0 0;color:#7f7f8a;font-size:11px;line-height:1.6;text-align:center;">
                                        Puedes cancelar hasta 2 horas antes de tu cita.
                                    </p>
                                @endif
                            @else
                                <h1 style="margin:0;color:#f5efe3;font-size:27px;line-height:1.25;font-weight:700;">
                                    {{ $asunto }}
                                </h1>

                                <p style="margin:16px 0 0 0;color:#b9b9c3;font-size:15px;line-height:1.7;">
                                    {!! nl2br(e($mensaje)) !!}
                                </p>
                            @endif
                        </td>
                    </tr>

                    <tr>
                        <td style="padding:26px 32px 30px 32px;">
                            <div style="height:1px;background-color:#2b2b33;font-size:0;line-height:0;">&nbsp;</div>
                            <p style="margin:18px 0 0 0;color:#6f6f7a;font-size:11px;line-height:1.7;">
                                Blackhound Barber Studio<br>
                                Av. Principal 123, Santa Cruz, Bolivia<br>
                                Este correo fue enviado automáticamente.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
