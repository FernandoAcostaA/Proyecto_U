<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;

class VerificarEmailNotification extends VerifyEmail implements ShouldQueue
{
    use Queueable;

    public function toMail($notifiable): MailMessage
    {
        $url = $this->verificationUrl($notifiable);

        return (new MailMessage)
            ->subject('Verifica tu correo - Blackhound')
            ->greeting('Hola')
            ->line('Gracias por crear tu cuenta en Blackhound.')
            ->line('Confirma tu correo para poder gestionar tus citas, reprogramarlas o cancelarlas.')
            ->action('Verificar correo', $url)
            ->line('Si no creaste esta cuenta, puedes ignorar este mensaje.')
            ->salutation('Blackhound Barber Studio');
    }
}
