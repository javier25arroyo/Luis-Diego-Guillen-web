<?php
/**
 * Siembra ÚNICA de contenido inicial (archivo desechable).
 *
 * Copia a WordPress el contenido que hasta ahora vivía en el código del sitio
 * (textos de «Ajustes del sitio», las obras «El néctar de las tinieblas» y «La
 * alquimia de la Bestia», sus reseñas, sus portadas y el retrato del autor)
 * para que el cliente lo vea y lo edite desde el panel.
 *
 * Uso: subir este archivo Y ldg-seed-data.json a wp-content/mu-plugins/, entrar
 * como administrador a Herramientas → «Sembrar contenido inicial» y pulsar el
 * botón. Después, borrar ambos archivos. Datos generados con
 * `node scripts/wordpress/build-seed.mjs` (no editar el JSON a mano).
 *
 * Idempotente: nunca pisa lo que ya tiene valor ni recrea lo que existe (aunque
 * esté en borrador o en la papelera). Es seguro pulsar el botón más de una vez.
 * No envía `year` ni `pages` de las obras: el cliente aún no los aportó.
 */

if (!defined('ABSPATH')) {
    exit;
}

add_action('admin_menu', function () {
    add_management_page('Sembrar contenido inicial', 'Sembrar contenido inicial', 'manage_options', 'ldg-seed', 'ldg_seed_page');
});

function ldg_seed_page()
{
    if (!current_user_can('manage_options')) {
        wp_die('Sin permiso.');
    }

    $file = __DIR__ . '/ldg-seed-data.json';
    $data = is_readable($file) ? json_decode((string) file_get_contents($file), true) : null;

    echo '<div class="wrap"><h1>Sembrar contenido inicial</h1>';

    if (!is_array($data)) {
        echo '<p>No se encontró <code>ldg-seed-data.json</code> junto a este archivo (en <code>mu-plugins</code>).</p></div>';
        return;
    }
    if (!function_exists('update_field')) {
        echo '<p>Falta activar el plugin <strong>Advanced Custom Fields</strong>.</p></div>';
        return;
    }

    if (isset($_POST['ldg_seed'])) {
        check_admin_referer('ldg_seed');
        $base = isset($_POST['image_base']) ? esc_url_raw(wp_unslash($_POST['image_base'])) : '';
        $log = ldg_seed_run($data, $base ?: $data['imageBase']);
        echo '<h2>Resultado</h2><ul style="list-style:disc;margin-left:20px">';
        foreach ($log as $line) {
            echo '<li>' . esc_html($line) . '</li>';
        }
        echo '</ul><p>Cuando todo se vea bien, borre <code>ldg-seed.php</code> y <code>ldg-seed-data.json</code> de <code>mu-plugins</code>.</p>';
    }

    echo '<p>Crea (si no existen) la página «Ajustes del sitio», las dos obras y sus reseñas, y descarga las portadas y el retrato desde el sitio publicado. No modifica nada que ya tenga contenido.</p>';
    echo '<form method="post">';
    wp_nonce_field('ldg_seed');
    echo '<p><label>Sitio del que se descargan las imágenes:<br><input type="url" name="image_base" class="regular-text" value="' . esc_attr($data['imageBase']) . '"></label></p>';
    echo '<p><button class="button button-primary" name="ldg_seed" value="1">Sembrar contenido</button></p>';
    echo '</form></div>';
}

function ldg_seed_is_empty($value)
{
    return $value === '' || $value === null || $value === false || $value === [];
}

/** Descarga una imagen a la biblioteca de medios; devuelve el ID del adjunto o WP_Error. */
function ldg_seed_sideload($url, $post_id, $alt)
{
    require_once ABSPATH . 'wp-admin/includes/media.php';
    require_once ABSPATH . 'wp-admin/includes/file.php';
    require_once ABSPATH . 'wp-admin/includes/image.php';

    $attachment_id = media_sideload_image($url, $post_id, $alt, 'id');
    if (!is_wp_error($attachment_id)) {
        update_post_meta($attachment_id, '_wp_attachment_image_alt', wp_slash($alt));
    }
    return $attachment_id;
}

function ldg_seed_run(array $data, $image_base)
{
    $log = [];
    $image_base = untrailingslashit($image_base);

    // --- Página «Ajustes del sitio» (campos de Meta Box: se guardan como meta con el id del campo).
    $settings = $data['settings'];
    $page = get_page_by_path($settings['slug'], OBJECT, 'page');
    if ($page) {
        $page_id = $page->ID;
        $log[] = 'Página «' . $settings['title'] . '»: ya existe (estado: ' . $page->post_status . ').';
        if ($page->post_status !== 'publish') {
            $log[] = 'AVISO: la página no está publicada; el sitio no la verá hasta que se publique.';
        }
    } else {
        $page_id = wp_insert_post(wp_slash([
            'post_type' => 'page',
            'post_status' => 'publish',
            'post_title' => $settings['title'],
            'post_name' => $settings['slug'],
        ]), true);
        if (is_wp_error($page_id)) {
            return array_merge($log, ['ERROR al crear la página de ajustes: ' . $page_id->get_error_message()]);
        }
        $log[] = 'Página «' . $settings['title'] . '»: creada.';
    }

    $set = 0;
    $kept = 0;
    foreach ($settings['meta'] as $key => $value) {
        if (ldg_seed_is_empty($value)) {
            continue;
        }
        if (!ldg_seed_is_empty(get_post_meta($page_id, $key, true))) {
            $kept++;
            continue;
        }
        update_post_meta($page_id, $key, wp_slash($value));
        $set++;
    }
    $log[] = "Ajustes: $set campos rellenados, $kept ya tenían valor (no se tocaron).";

    if (!empty($settings['portrait']) && ldg_seed_is_empty(get_post_meta($page_id, 'author_portrait', true))) {
        $attachment_id = ldg_seed_sideload($image_base . $settings['portrait'], $page_id, $settings['meta']['author_portrait_label'] ?? '');
        if (is_wp_error($attachment_id)) {
            $log[] = 'ERROR al descargar el retrato: ' . $attachment_id->get_error_message();
        } else {
            update_post_meta($page_id, 'author_portrait', $attachment_id);
            $log[] = 'Retrato del autor: descargado y asignado.';
        }
    }

    // --- Obras (campos ACF: se guardan por clave de campo para dejar también la referencia).
    foreach ($data['publications'] as $i => $pub) {
        $existing = get_page_by_path($pub['slug'], OBJECT, 'publicacion');
        if ($existing) {
            $post_id = $existing->ID;
            $log[] = 'Obra «' . $pub['title'] . '»: ya existe (no se tocaron sus campos).';
        } else {
            // La lista viene de la más antigua a la más reciente: un minuto menos por cada
            // posición previa al final deja a la última primera en la REST (orden por fecha).
            $post_id = wp_insert_post(wp_slash([
                'post_type' => 'publicacion',
                'post_status' => 'publish',
                'post_title' => $pub['title'],
                'post_name' => $pub['slug'],
                'post_date' => wp_date('Y-m-d H:i:s', time() - 60 * (count($data['publications']) - 1 - $i)),
            ]), true);
            if (is_wp_error($post_id)) {
                $log[] = 'ERROR al crear «' . $pub['title'] . '»: ' . $post_id->get_error_message();
                continue;
            }
            foreach ($pub['meta'] as $name => $value) {
                update_field('field_pub_' . $name, $value, $post_id);
            }
            $log[] = 'Obra «' . $pub['title'] . '»: creada (sin año ni páginas: los completa el cliente).';
        }

        if (!empty($pub['cover']) && !has_post_thumbnail($post_id)) {
            $attachment_id = ldg_seed_sideload($image_base . $pub['cover'], $post_id, 'Portada de «' . $pub['title'] . '»');
            if (is_wp_error($attachment_id)) {
                $log[] = 'ERROR al descargar la portada de «' . $pub['title'] . '»: ' . $attachment_id->get_error_message();
            } else {
                set_post_thumbnail($post_id, $attachment_id);
                $log[] = 'Portada de «' . $pub['title'] . '»: descargada y asignada como imagen destacada.';
            }
        }
    }

    // --- Reseñas (se reconocen por su enlace).
    foreach ($data['reviews'] as $review) {
        $found = get_posts([
            'post_type' => 'resena',
            'post_status' => 'any',
            'meta_key' => 'url',
            'meta_value' => $review['meta']['url'],
            'numberposts' => 1,
            'fields' => 'ids',
        ]);
        if ($found) {
            $log[] = 'Reseña «' . $review['title'] . '»: ya existe.';
            continue;
        }
        $post_id = wp_insert_post(wp_slash([
            'post_type' => 'resena',
            'post_status' => 'publish',
            'post_title' => $review['title'],
            // La fecha real de la reseña ordena el listado como hasta ahora (más reciente primero).
            'post_date' => $review['date'] . ' 12:00:00',
        ]), true);
        if (is_wp_error($post_id)) {
            $log[] = 'ERROR al crear la reseña «' . $review['title'] . '»: ' . $post_id->get_error_message();
            continue;
        }
        foreach ($review['meta'] as $name => $value) {
            update_field('field_resena_' . $name, $value, $post_id);
        }
        $log[] = 'Reseña «' . $review['title'] . '»: creada.';
    }

    return $log;
}
