<?php
/**
 * Relay de correo saliente para el formulario de contacto del frontend.
 *
 * Cloudflare Email Sending exige el plan Workers Paid para poder enviar
 * desde un dominio propio (ver GUIA_CORTE_PRODUCCION.md, Paso 4.2). En vez
 * de pagar ese plan, el Worker llama a este endpoint y WordPress entrega el
 * correo con wp_mail() usando el MTA local de HostGator — infraestructura
 * que ya está pagada. Ver src/pages/api/contact.ts en el repo del frontend.
 *
 * Protegido por un secreto compartido (header X-Relay-Secret) que debe
 * definirse en wp-config.php de este servidor:
 *
 *   define('LDG_CONTACT_RELAY_SECRET', '...');
 *
 * y coincidir con el secreto CONTACT_RELAY_SECRET del Worker
 * (`wrangler secret put CONTACT_RELAY_SECRET`). Nunca se define aquí ni se
 * versiona en git.
 */

if (!defined('ABSPATH')) {
    exit;
}

add_action('rest_api_init', function () {
    register_rest_route('ldg/v1', '/relay-mail', [
        'methods' => 'POST',
        'callback' => 'ldg_relay_mail',
        'permission_callback' => 'ldg_relay_mail_authorized',
    ]);

    // Contador de lecturas (artículos, Summa) y vistas (recursos): lo llama el
    // Worker (src/pages/api/view.ts) con el mismo secreto compartido.
    register_rest_route('ldg/v1', '/view', [
        'methods' => 'POST',
        'callback' => 'ldg_count_view',
        'permission_callback' => 'ldg_relay_mail_authorized',
    ]);
});

function ldg_count_view(WP_REST_Request $request)
{
    $id = (int) $request->get_param('id');

    if ($id <= 0 || !in_array(get_post_type($id), ['articulo', 'summa', 'recurso'], true) || get_post_status($id) !== 'publish') {
        return new WP_Error('bad_request', 'Entrada inválida.', ['status' => 400]);
    }

    // Lectura+escritura no atómica: un cruce simultáneo puede perder una
    // visita, aceptable para un contador informativo.
    $reads = (int) get_post_meta($id, 'reads', true) + 1;
    update_post_meta($id, 'reads', $reads);

    return ['ok' => true, 'reads' => $reads];
}

function ldg_relay_mail_authorized(WP_REST_Request $request): bool
{
    if (!defined('LDG_CONTACT_RELAY_SECRET') || LDG_CONTACT_RELAY_SECRET === '') {
        return false;
    }

    $provided = $request->get_header('x-relay-secret') ?? '';

    return hash_equals(LDG_CONTACT_RELAY_SECRET, $provided);
}

function ldg_relay_mail(WP_REST_Request $request)
{
    $to = trim((string) $request->get_param('to'));
    $from_email = trim((string) $request->get_param('from_email'));
    $from_name = preg_replace('/[\r\n]+/', ' ', trim((string) $request->get_param('from_name')));
    $reply_to_email = trim((string) $request->get_param('reply_to_email'));
    $reply_to_name = preg_replace('/[\r\n]+/', ' ', trim((string) $request->get_param('reply_to_name')));
    $subject = trim((string) $request->get_param('subject'));
    $html = (string) $request->get_param('html');

    if (
        !is_email($to) ||
        !is_email($from_email) ||
        !is_email($reply_to_email) ||
        $subject === '' ||
        $html === '' ||
        strlen($subject) > 300 ||
        strlen($html) > 20000
    ) {
        return new WP_Error('bad_request', 'Parámetros inválidos.', ['status' => 400]);
    }

    $from_display = $from_name !== '' ? "{$from_name} <{$from_email}>" : $from_email;
    $reply_to_display = $reply_to_name !== '' ? "{$reply_to_name} <{$reply_to_email}>" : $reply_to_email;

    $headers = [
        'Content-Type: text/html; charset=UTF-8',
        "From: {$from_display}",
        "Reply-To: {$reply_to_display}",
    ];

    $sent = wp_mail($to, $subject, $html, $headers);

    if (!$sent) {
        return new WP_Error('send_failed', 'wp_mail() no pudo entregar el correo.', ['status' => 502]);
    }

    return ['ok' => true];
}
