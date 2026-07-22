<?php
/**
 * Site content model for the headless WordPress CMS.
 *
 * Mirrors docs/wordpress/content-model.md exactly. Field names, CPT rest
 * bases and the settings-page slug must stay in sync with
 * src/content/adapters/wordpress.types.ts and wordpress.mappers.ts.
 */

if (!defined('ABSPATH')) {
    exit;
}

// -----------------------------------------------------------------------
// Custom Post Types
// -----------------------------------------------------------------------
add_action('init', function () {
    $cpts = [
        'articulo' => [
            'singular' => 'Artículo',
            'plural' => 'Artículos',
            'icon' => 'dashicons-edit-page',
        ],
        'publicacion' => [
            'singular' => 'Publicación',
            'plural' => 'Publicaciones',
            'icon' => 'dashicons-book',
        ],
        'podcast' => [
            'singular' => 'Episodio de podcast',
            'plural' => 'Podcast',
            'icon' => 'dashicons-microphone',
        ],
        'multimedia' => [
            'singular' => 'Recurso multimedia',
            'plural' => 'Multimedia',
            'icon' => 'dashicons-video-alt3',
        ],
        'resena' => [
            'singular' => 'Reseña',
            'plural' => 'Reseñas',
            'icon' => 'dashicons-star-filled',
        ],
    ];

    foreach ($cpts as $slug => $labels) {
        register_post_type($slug, [
            'label' => $labels['plural'],
            'labels' => [
                'name' => $labels['plural'],
                'singular_name' => $labels['singular'],
                'add_new_item' => 'Añadir ' . $labels['singular'],
                'edit_item' => 'Editar ' . $labels['singular'],
                'new_item' => 'Nuevo ' . $labels['singular'],
                'view_item' => 'Ver ' . $labels['singular'],
                'all_items' => $labels['plural'],
                'search_items' => 'Buscar ' . $labels['plural'],
                'not_found' => 'No se encontraron ' . $labels['plural'],
            ],
            'public' => true,
            'show_in_rest' => true,
            'rest_base' => $slug,
            'menu_icon' => $labels['icon'],
            'menu_position' => 20,
            'supports' => ['title', 'editor', 'excerpt', 'thumbnail', 'revisions'],
            'has_archive' => true,
        ]);
    }
});

// -----------------------------------------------------------------------
// ACF field groups: one per CPT, all simple fields (no repeaters needed).
// -----------------------------------------------------------------------
add_action('acf/init', function () {
    if (!function_exists('acf_add_local_field_group')) {
        return;
    }

    acf_add_local_field_group([
        'key' => 'group_articulo',
        'title' => 'Campos de Artículo',
        'show_in_rest' => 1,
        'location' => [[['param' => 'post_type', 'operator' => '==', 'value' => 'articulo']]],
        'fields' => [
            ['key' => 'field_articulo_category', 'name' => 'category', 'label' => 'Categoría', 'type' => 'text', 'required' => 1],
            ['key' => 'field_articulo_read_time', 'name' => 'read_time', 'label' => 'Tiempo de lectura', 'type' => 'text', 'required' => 1],
            ['key' => 'field_articulo_reads', 'name' => 'reads', 'label' => 'Lecturas', 'type' => 'number'],
            ['key' => 'field_articulo_tags', 'name' => 'tags', 'label' => 'Etiquetas (separadas por coma)', 'type' => 'text'],
        ],
    ]);

    acf_add_local_field_group([
        'key' => 'group_publicacion',
        'title' => 'Campos de Publicación',
        'show_in_rest' => 1,
        'location' => [[['param' => 'post_type', 'operator' => '==', 'value' => 'publicacion']]],
        'fields' => [
            [
                'key' => 'field_pub_cat', 'name' => 'cat', 'label' => 'Categoría del catálogo', 'type' => 'select', 'required' => 1,
                'choices' => [
                    'novelas' => 'Novelas',
                    'divulgacion' => 'Divulgación',
                    'relatos' => 'Relatos',
                    'ensayos' => 'Ensayos',
                    'colaboraciones' => 'Colaboraciones',
                ],
            ],
            ['key' => 'field_pub_genre', 'name' => 'genre', 'label' => 'Género', 'type' => 'text', 'required' => 1],
            ['key' => 'field_pub_year', 'name' => 'year', 'label' => 'Año', 'type' => 'text', 'required' => 1],
            ['key' => 'field_pub_pages', 'name' => 'pages', 'label' => 'Páginas', 'type' => 'number', 'required' => 1],
            ['key' => 'field_pub_publisher', 'name' => 'publisher', 'label' => 'Editorial', 'type' => 'text', 'required' => 1],
            ['key' => 'field_pub_awards', 'name' => 'awards', 'label' => 'Premios', 'type' => 'text'],
            ['key' => 'field_pub_backcover', 'name' => 'backcover', 'label' => 'Contraportada', 'type' => 'textarea', 'required' => 1],
            ['key' => 'field_pub_review', 'name' => 'review', 'label' => 'Reseña breve', 'type' => 'textarea'],
        ],
    ]);

    foreach (['podcast' => 'Podcast', 'multimedia' => 'Multimedia'] as $slug => $label) {
        acf_add_local_field_group([
            'key' => 'group_' . $slug,
            'title' => 'Campos de ' . $label,
            'show_in_rest' => 1,
            'location' => [[['param' => 'post_type', 'operator' => '==', 'value' => $slug]]],
            'fields' => [
                ['key' => 'field_' . $slug . '_category', 'name' => 'category', 'label' => 'Categoría', 'type' => 'text', 'required' => 1],
                ['key' => 'field_' . $slug . '_duration', 'name' => 'duration', 'label' => 'Duración', 'type' => 'text', 'required' => 1],
                ['key' => 'field_' . $slug . '_plays', 'name' => 'plays', 'label' => 'Reproducciones', 'type' => 'number'],
                ['key' => 'field_' . $slug . '_excerpt', 'name' => 'excerpt', 'label' => 'Resumen', 'type' => 'textarea', 'required' => 1],
            ],
        ]);
    }

    acf_add_local_field_group([
        'key' => 'group_resena',
        'title' => 'Campos de Reseña',
        'show_in_rest' => 1,
        'location' => [[['param' => 'post_type', 'operator' => '==', 'value' => 'resena']]],
        'fields' => [
            ['key' => 'field_resena_source', 'name' => 'source', 'label' => 'Medio', 'type' => 'text', 'required' => 1],
            ['key' => 'field_resena_date_label', 'name' => 'date_label', 'label' => 'Fecha (texto)', 'type' => 'text', 'required' => 1],
            ['key' => 'field_resena_about', 'name' => 'about', 'label' => 'Obra reseñada', 'type' => 'text', 'required' => 1],
            ['key' => 'field_resena_url', 'name' => 'url', 'label' => 'Enlace', 'type' => 'url', 'required' => 1],
        ],
    ]);
});

// -----------------------------------------------------------------------
// Meta Box field group: site settings page (needs repeaters, ACF free
// doesn't have those — Meta Box's "group" field with clone=true does).
// -----------------------------------------------------------------------
add_filter('rwmb_meta_boxes', function ($meta_boxes) {
    $meta_boxes[] = [
        'title' => 'Ajustes del sitio (contenido global)',
        'id' => 'site_settings',
        'post_types' => ['page'],
        'context' => 'normal',
        'priority' => 'high',
        'fields' => [
            ['id' => 'site_name', 'name' => 'Nombre del sitio', 'type' => 'text', 'required' => true],
            ['id' => 'roles', 'name' => 'Línea del autor', 'type' => 'text'],
            ['id' => 'tagline', 'name' => 'Lema', 'type' => 'text'],
            ['id' => 'email', 'name' => 'Correo de contacto', 'type' => 'email', 'required' => true],
            ['id' => 'license', 'name' => 'Licencia', 'type' => 'text'],
            [
                'id' => 'nav_items', 'name' => 'Navegación principal', 'type' => 'group', 'clone' => true, 'sort_clone' => true,
                'fields' => [
                    ['id' => 'label', 'name' => 'Etiqueta', 'type' => 'text'],
                    ['id' => 'to', 'name' => 'Ruta', 'type' => 'text'],
                ],
            ],
            ['id' => 'home_hero_eyebrow', 'name' => 'Hero: eyebrow', 'type' => 'text'],
            ['id' => 'home_hero_title', 'name' => 'Hero: título', 'type' => 'textarea'],
            ['id' => 'home_hero_lead', 'name' => 'Hero: texto', 'type' => 'textarea'],
            ['id' => 'home_featured_title', 'name' => 'Destacado: título', 'type' => 'text'],
            ['id' => 'home_featured_slug', 'name' => 'Destacado: slug de artículo', 'type' => 'text'],
            ['id' => 'home_image_label', 'name' => 'Etiqueta de imagen de portada', 'type' => 'text'],
            [
                'id' => 'home_news', 'name' => 'Noticias (ticker)', 'type' => 'group', 'clone' => true, 'sort_clone' => true,
                'fields' => [
                    ['id' => 'date', 'name' => 'Fecha', 'type' => 'text'],
                    ['id' => 'text', 'name' => 'Texto', 'type' => 'text'],
                ],
            ],
            [
                'id' => 'home_stats', 'name' => 'Estadísticas de portada', 'type' => 'group', 'clone' => true, 'sort_clone' => true,
                'fields' => [
                    ['id' => 'value', 'name' => 'Valor', 'type' => 'text'],
                    ['id' => 'label', 'name' => 'Etiqueta', 'type' => 'text'],
                ],
            ],
            ['id' => 'home_articles_eyebrow', 'name' => 'Eyebrow artículos', 'type' => 'text'],
            ['id' => 'home_publications_eyebrow', 'name' => 'Eyebrow publicaciones', 'type' => 'text'],
            ['id' => 'home_summa_eyebrow', 'name' => 'Eyebrow Summa', 'type' => 'text'],
            ['id' => 'home_summa_title', 'name' => 'Título bloque Summa', 'type' => 'text'],
            ['id' => 'home_summa_lead', 'name' => 'Texto bloque Summa', 'type' => 'textarea'],
            ['id' => 'home_podcasts_eyebrow', 'name' => 'Eyebrow podcasts', 'type' => 'text'],
            ['id' => 'home_multimedia_eyebrow', 'name' => 'Eyebrow multimedia', 'type' => 'text'],
            ['id' => 'home_newsletter_eyebrow', 'name' => 'Eyebrow newsletter', 'type' => 'text'],
            ['id' => 'home_newsletter_title', 'name' => 'Título newsletter', 'type' => 'text'],
            ['id' => 'home_newsletter_lead', 'name' => 'Texto newsletter', 'type' => 'textarea'],
            ['id' => 'author_eyebrow', 'name' => 'Autor: eyebrow', 'type' => 'text'],
            ['id' => 'author_name', 'name' => 'Autor: nombre', 'type' => 'text'],
            ['id' => 'author_intro', 'name' => 'Autor: párrafo de intro', 'type' => 'textarea', 'clone' => true, 'sort_clone' => true, 'add_button' => 'Añadir párrafo'],
            [
                'id' => 'author_stats', 'name' => 'Autor: estadísticas', 'type' => 'group', 'clone' => true, 'sort_clone' => true,
                'fields' => [
                    ['id' => 'value', 'name' => 'Valor', 'type' => 'text'],
                    ['id' => 'label', 'name' => 'Etiqueta', 'type' => 'text'],
                ],
            ],
            ['id' => 'author_signature', 'name' => 'Autor: firma', 'type' => 'text'],
            ['id' => 'author_portrait_label', 'name' => 'Autor: etiqueta de retrato', 'type' => 'text'],
            ['id' => 'author_gallery_labels', 'name' => 'Autor: etiqueta de galería', 'type' => 'text', 'clone' => true, 'sort_clone' => true, 'add_button' => 'Añadir etiqueta'],
            ['id' => 'author_articles_cta', 'name' => 'Autor: CTA a artículos', 'type' => 'text'],
            ['id' => 'author_publications_cta', 'name' => 'Autor: CTA a publicaciones', 'type' => 'text'],
            ['id' => 'summa_eyebrow', 'name' => 'Summa: eyebrow', 'type' => 'text'],
            ['id' => 'summa_title', 'name' => 'Summa: título', 'type' => 'text'],
            ['id' => 'summa_intro', 'name' => 'Summa: intro', 'type' => 'textarea'],
            [
                'id' => 'summa_areas', 'name' => 'Summa: áreas de pensamiento', 'type' => 'group', 'clone' => true, 'sort_clone' => true,
                'fields' => [
                    ['id' => 'kind', 'name' => 'Tipo', 'type' => 'select', 'options' => ['entrada' => 'Entrada', 'recurso' => 'Recurso'], 'std' => 'entrada'],
                    ['id' => 'title', 'name' => 'Título', 'type' => 'text'],
                    ['id' => 'desc', 'name' => 'Descripción', 'type' => 'textarea'],
                ],
            ],
            ['id' => 'summa_resources_title', 'name' => 'Summa: título de recursos', 'type' => 'text'],
            ['id' => 'footer_eyebrow', 'name' => 'Pie: eyebrow', 'type' => 'text'],
            ['id' => 'footer_summary', 'name' => 'Pie: resumen del sitio', 'type' => 'textarea'],
            [
                'id' => 'footer_features', 'name' => 'Pie: accesos rápidos', 'type' => 'group', 'clone' => true, 'sort_clone' => true,
                'fields' => [
                    ['id' => 'label', 'name' => 'Etiqueta', 'type' => 'text'],
                    ['id' => 'to', 'name' => 'Ruta', 'type' => 'text'],
                    ['id' => 'icon', 'name' => 'Ícono', 'type' => 'select', 'options' => ['book' => 'book', 'headphones' => 'headphones', 'play' => 'play']],
                ],
            ],
            [
                'id' => 'footer_columns', 'name' => 'Pie: columnas de enlaces', 'type' => 'group', 'clone' => true, 'sort_clone' => true,
                'fields' => [
                    ['id' => 'title', 'name' => 'Título de columna', 'type' => 'text'],
                    [
                        'id' => 'links', 'name' => 'Enlaces', 'type' => 'group', 'clone' => true, 'sort_clone' => true,
                        'fields' => [
                            ['id' => 'label', 'name' => 'Etiqueta', 'type' => 'text'],
                            ['id' => 'to', 'name' => 'Ruta', 'type' => 'text'],
                        ],
                    ],
                ],
            ],
            ['id' => 'footer_subscribe_label', 'name' => 'Pie: botón de suscripción', 'type' => 'text'],
            ['id' => 'footer_email_label', 'name' => 'Pie: botón de correo', 'type' => 'text'],
            ['id' => 'footer_legal', 'name' => 'Pie: texto legal', 'type' => 'textarea'],
            ['id' => 'footer_integrity', 'name' => 'Pie: aviso de integridad científica', 'type' => 'textarea'],
            ['id' => 'contact_eyebrow', 'name' => 'Contacto: eyebrow', 'type' => 'text'],
            ['id' => 'contact_title', 'name' => 'Contacto: título', 'type' => 'text'],
            ['id' => 'contact_intro', 'name' => 'Contacto: intro', 'type' => 'textarea'],
            ['id' => 'contact_policy', 'name' => 'Contacto: política de convivencia', 'type' => 'textarea'],
        ],
    ];

    return $meta_boxes;
});

// -----------------------------------------------------------------------
// REST bridge: expose the Meta Box values on `page` responses under the
// same `acf` key the frontend adapter expects (see wordpress.ts).
//
// Field type per key — the single list the REST callback loops over.
// Keep in sync with the `rwmb_meta_boxes` field definitions above.
// -----------------------------------------------------------------------
const SITE_SETTINGS_FIELD_TYPES = [
    'site_name' => 'simple',
    'roles' => 'simple',
    'tagline' => 'simple',
    'email' => 'simple',
    'license' => 'simple',
    'nav_items' => 'group',
    'home_hero_eyebrow' => 'simple',
    'home_hero_title' => 'simple',
    'home_hero_lead' => 'simple',
    'home_featured_title' => 'simple',
    'home_featured_slug' => 'simple',
    'home_image_label' => 'simple',
    'home_news' => 'group',
    'home_stats' => 'group',
    'home_articles_eyebrow' => 'simple',
    'home_publications_eyebrow' => 'simple',
    'home_summa_eyebrow' => 'simple',
    'home_summa_title' => 'simple',
    'home_summa_lead' => 'simple',
    'home_podcasts_eyebrow' => 'simple',
    'home_multimedia_eyebrow' => 'simple',
    'home_newsletter_eyebrow' => 'simple',
    'home_newsletter_title' => 'simple',
    'home_newsletter_lead' => 'simple',
    'author_eyebrow' => 'simple',
    'author_name' => 'simple',
    'author_intro' => 'text_list',
    'author_stats' => 'group',
    'author_signature' => 'simple',
    'author_portrait_label' => 'simple',
    'author_gallery_labels' => 'text_list',
    'author_articles_cta' => 'simple',
    'author_publications_cta' => 'simple',
    'summa_eyebrow' => 'simple',
    'summa_title' => 'simple',
    'summa_intro' => 'simple',
    'summa_areas' => 'group',
    'summa_resources_title' => 'simple',
    'footer_eyebrow' => 'simple',
    'footer_summary' => 'simple',
    'footer_features' => 'group',
    'footer_subscribe_label' => 'simple',
    'footer_email_label' => 'simple',
    'footer_legal' => 'simple',
    'footer_integrity' => 'simple',
    'contact_eyebrow' => 'simple',
    'contact_title' => 'simple',
    'contact_intro' => 'simple',
    'contact_policy' => 'simple',
];

function site_settings_meta_simple(string $key, int $post_id)
{
    $value = rwmb_meta($key, [], $post_id);
    return is_string($value) ? trim($value) : $value;
}

function site_settings_meta_group_list(string $key, int $post_id): array
{
    $rows = rwmb_meta($key, ['type' => 'group'], $post_id);
    return is_array($rows) ? array_values($rows) : [];
}

function site_settings_meta_text_list(string $key, int $post_id): array
{
    $rows = rwmb_meta($key, [], $post_id);
    return is_array($rows) ? array_values(array_filter($rows, fn ($v) => $v !== '' && $v !== null)) : [];
}

function site_settings_meta_footer_columns(int $post_id): array
{
    return array_map(function ($col) {
        return [
            'title' => $col['title'] ?? '',
            'links' => isset($col['links']) && is_array($col['links']) ? array_values($col['links']) : [],
        ];
    }, site_settings_meta_group_list('footer_columns', $post_id));
}

function get_site_settings_for_rest(int $post_id): array
{
    $settings = [];

    foreach (SITE_SETTINGS_FIELD_TYPES as $key => $type) {
        $settings[$key] = match ($type) {
            'group' => site_settings_meta_group_list($key, $post_id),
            'text_list' => site_settings_meta_text_list($key, $post_id),
            default => site_settings_meta_simple($key, $post_id),
        };
    }

    $settings['footer_columns'] = site_settings_meta_footer_columns($post_id);

    return $settings;
}

add_action('rest_api_init', function () {
    // Priority 100: must run after ACF's own rest_api_init registration so
    // ours wins the `acf` field on `page` (ACF registers an empty one there
    // since no ACF field group targets `page`).
    register_rest_field('page', 'acf', [
        'get_callback' => function ($post_arr) {
            if (!function_exists('rwmb_meta')) {
                return new stdClass();
            }

            return get_site_settings_for_rest($post_arr['id']);
        },
        'schema' => null,
    ]);
}, 100);
