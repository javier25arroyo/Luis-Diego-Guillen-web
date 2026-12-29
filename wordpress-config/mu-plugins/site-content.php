<?php
/**
 * Site content model for the headless WordPress CMS.
 *
 * Mirrors docs/wordpress/content-model.md exactly. Field names, CPT rest
 * bases and the settings-page slug must stay in sync with
 * src/cms/adapters/wordpress.types.ts and wordpress.mappers.ts.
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
        'summa' => [
            'singular' => 'Entrada de Summa',
            'plural' => 'Summa Scientiae',
            'icon' => 'dashicons-lightbulb',
        ],
        'recurso' => [
            'singular' => 'Entrada de recurso',
            'plural' => 'Recursos y bibliotecas',
            'icon' => 'dashicons-book-alt',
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
            // `page-attributes` da el campo «Orden» (menu_order) y es lo que lee
            // el plugin de arrastrar y soltar «Simple Page Ordering».
            'supports' => array_merge(
                ['title', 'editor', 'excerpt', 'thumbnail', 'revisions'],
                in_array($slug, ['publicacion', 'resena'], true) ? ['page-attributes'] : []
            ),
            'has_archive' => true,
        ]);
    }
});

// -----------------------------------------------------------------------
// Orden de publicaciones y reseñas: el que fija el cliente con «Orden» (menor
// primero); a igual valor, la más reciente primero. Una petición con
// `orderby` explícito conserva su orden.
// -----------------------------------------------------------------------
foreach (['publicacion', 'resena'] as $ldg_ordered_type) {
    add_filter("rest_{$ldg_ordered_type}_query", function ($args, $request) {
        if (!array_key_exists('orderby', $request->get_query_params())) {
            $args['orderby'] = ['menu_order' => 'ASC', 'date' => 'DESC'];
        }
        return $args;
    }, 10, 2);
}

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
            ['key' => 'field_pub_isbn', 'name' => 'isbn', 'label' => 'ISBN (no se muestra; lo leen los buscadores)', 'type' => 'text'],
            ['key' => 'field_pub_publisher', 'name' => 'publisher', 'label' => 'Editorial', 'type' => 'text', 'required' => 1],
            ['key' => 'field_pub_awards', 'name' => 'awards', 'label' => 'Premios (separar con ";"; enlace opcional tras " | ": «Premio X | https://…»)', 'type' => 'text'],
            ['key' => 'field_pub_backcover', 'name' => 'backcover', 'label' => 'Contraportada', 'type' => 'textarea', 'required' => 1],
            ['key' => 'field_pub_review', 'name' => 'review', 'label' => 'Reseña breve', 'type' => 'textarea'],
            ['key' => 'field_pub_buy_url', 'name' => 'buy_url', 'label' => 'Enlace del botón "Obtener" (tienda o editorial)', 'type' => 'url'],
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
        'key' => 'group_summa',
        'title' => 'Campos de Entrada de Summa',
        'show_in_rest' => 1,
        'location' => [[['param' => 'post_type', 'operator' => '==', 'value' => 'summa']]],
        'fields' => [
            // Las 4 categorías editoriales fijas (docs/concepto-sitio-web-mandamientos.md §7).
            // El valor guardado es el nombre visible: el frontend lo compara con
            // SUMMA_CATEGORIES (src/data/constants.ts) para armar /summa/<categoría>.
            [
                'key' => 'field_summa_category', 'name' => 'category', 'label' => 'Categoría', 'type' => 'select', 'required' => 1,
                'choices' => [
                    'El espíritu de la ciencia' => 'El espíritu de la ciencia',
                    'Comprendiendo la gran familia humana' => 'Comprendiendo la gran familia humana',
                    'Ciencia, cultura y sociedad' => 'Ciencia, cultura y sociedad',
                    'Psicología y cognición' => 'Psicología y cognición',
                ],
            ],
            ['key' => 'field_summa_read_time', 'name' => 'read_time', 'label' => 'Tiempo de lectura', 'type' => 'text', 'required' => 1],
            ['key' => 'field_summa_reads', 'name' => 'reads', 'label' => 'Lecturas', 'type' => 'number'],
            ['key' => 'field_summa_tags', 'name' => 'tags', 'label' => 'Etiquetas (separadas por coma)', 'type' => 'text'],
        ],
    ]);

    acf_add_local_field_group([
        'key' => 'group_recurso',
        'title' => 'Campos de Recursos y bibliotecas',
        'show_in_rest' => 1,
        'location' => [[['param' => 'post_type', 'operator' => '==', 'value' => 'recurso']]],
        'fields' => [
            [
                'key' => 'field_recurso_category', 'name' => 'category', 'label' => 'Área del recurso',
                'type' => 'select', 'required' => 1,
                'instructions' => 'Seleccione la tarjeta de Recursos y bibliotecas donde aparecerá esta publicación.',
                'choices' => ldg_resource_categories(),
            ],
            ['key' => 'field_recurso_read_time', 'name' => 'read_time', 'label' => 'Tiempo de lectura (opcional)', 'type' => 'text'],
            // Mismo nombre que en artículos y Summa: el contador de contact-relay.php suma en `reads`.
            ['key' => 'field_recurso_reads', 'name' => 'reads', 'label' => 'Vistas', 'type' => 'number'],
            ['key' => 'field_recurso_tags', 'name' => 'tags', 'label' => 'Etiquetas (separadas por coma)', 'type' => 'text'],
        ],
    ]);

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
            ['key' => 'field_resena_by', 'name' => 'by', 'label' => 'Persona autora de la reseña', 'type' => 'text'],
            ['key' => 'field_resena_excerpt', 'name' => 'excerpt', 'label' => 'Texto completo de la reseña', 'type' => 'textarea'],
            ['key' => 'field_resena_pub_slug', 'name' => 'pub_slug', 'label' => 'Slug de la publicación reseñada (para mostrar su portada)', 'type' => 'text'],
        ],
    ]);
});

// -----------------------------------------------------------------------
// Meta Box field group: site settings page (needs repeaters, ACF free
// doesn't have those — Meta Box's "group" field with clone=true does).
// -----------------------------------------------------------------------
function ldg_resource_categories() {
    return [
        'biblioteca-de-la-ciencia' => 'Biblioteca de la ciencia',
        'para-comprender-mejor-la-ciencia' => 'Para comprender mejor la ciencia',
        'acceso-abierto-al-conocimiento' => 'Acceso abierto al conocimiento',
        'la-ciencia-en-imagenes-y-relatos' => 'La ciencia en imágenes y relatos',
    ];
}

add_filter('rwmb_meta_boxes', function ($meta_boxes) {
    $meta_boxes[] = [
        'title' => 'Ajustes del sitio (contenido global)',
        'id' => 'site_settings',
        'post_types' => ['page'],
        'context' => 'normal',
        'priority' => 'high',
        'fields' => [
            ['type' => 'heading', 'name' => 'Identidad del sitio'],
            ['id' => 'site_name', 'name' => 'Nombre del sitio', 'type' => 'text', 'required' => true],
            ['id' => 'roles', 'name' => 'Línea del autor', 'type' => 'text'],
            ['id' => 'tagline', 'name' => 'Lema', 'type' => 'text'],
            ['id' => 'email', 'name' => 'Correo de contacto', 'type' => 'email', 'required' => true],
            ['id' => 'license', 'name' => 'Licencia', 'type' => 'text'],
            ['type' => 'heading', 'name' => 'Navegación'],
            [
                'id' => 'nav_items', 'name' => 'Navegación principal', 'type' => 'group', 'clone' => true, 'sort_clone' => true,
                'fields' => [
                    ['id' => 'label', 'name' => 'Etiqueta', 'type' => 'text'],
                    ['id' => 'to', 'name' => 'Ruta', 'type' => 'text'],
                ],
            ],
            ['type' => 'heading', 'name' => 'Portada (Hero)'],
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
                    // 'text', no 'url': el tipo 'url' exige una URL absoluta y
                    // rechaza rutas internas como /articulos/mi-articulo.
                    ['id' => 'url', 'name' => 'Enlace (opcional: ruta interna /articulos/… o URL externa)', 'type' => 'text'],
                ],
            ],
            [
                'id' => 'home_stats', 'name' => 'Estadísticas de portada', 'type' => 'group', 'clone' => true, 'sort_clone' => true,
                'fields' => [
                    ['id' => 'value', 'name' => 'Valor', 'type' => 'text'],
                    ['id' => 'label', 'name' => 'Etiqueta', 'type' => 'text'],
                ],
            ],
            ['type' => 'heading', 'name' => 'Secciones de listado'],
            ['id' => 'home_articles_eyebrow', 'name' => 'Eyebrow artículos', 'type' => 'text'],
            ['id' => 'home_publications_eyebrow', 'name' => 'Eyebrow publicaciones', 'type' => 'text'],
            ['id' => 'home_summa_eyebrow', 'name' => 'Eyebrow Summa', 'type' => 'text'],
            ['id' => 'home_summa_title', 'name' => 'Título bloque Summa', 'type' => 'text'],
            ['id' => 'home_summa_lead', 'name' => 'Texto bloque Summa', 'type' => 'textarea'],
            ['id' => 'home_podcasts_eyebrow', 'name' => 'Eyebrow podcasts', 'type' => 'text'],
            ['id' => 'home_multimedia_eyebrow', 'name' => 'Eyebrow multimedia', 'type' => 'text'],
            ['type' => 'heading', 'name' => 'Newsletter'],
            ['id' => 'home_newsletter_eyebrow', 'name' => 'Eyebrow newsletter', 'type' => 'text'],
            ['id' => 'home_newsletter_title', 'name' => 'Título newsletter', 'type' => 'text'],
            ['id' => 'home_newsletter_lead', 'name' => 'Texto newsletter', 'type' => 'textarea'],
            ['type' => 'heading', 'name' => 'Autor'],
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
            ['id' => 'author_portrait', 'name' => 'Autor: retrato (foto vertical 3:4, p. ej. 1200 × 1600; se ve en la portada y en /autor)', 'type' => 'single_image'],
            ['id' => 'author_portrait_label', 'name' => 'Autor: etiqueta de retrato', 'type' => 'text'],
            ['id' => 'author_articles_cta', 'name' => 'Autor: CTA a artículos', 'type' => 'text'],
            ['id' => 'author_publications_cta', 'name' => 'Autor: CTA a publicaciones', 'type' => 'text'],
            ['type' => 'heading', 'name' => 'Summa'],
            ['id' => 'summa_eyebrow', 'name' => 'Summa: eyebrow', 'type' => 'text'],
            ['id' => 'summa_title', 'name' => 'Summa: título', 'type' => 'text'],
            ['id' => 'summa_intro', 'name' => 'Summa: intro', 'type' => 'textarea'],
            [
                'id' => 'summa_areas', 'name' => 'Summa: recursos recomendados', 'type' => 'group', 'clone' => true, 'sort_clone' => true,
                'fields' => [
                    ['id' => 'slug', 'name' => 'Área vinculada (seleccionar antes de cambiar el título)', 'type' => 'select', 'options' => ldg_resource_categories(), 'placeholder' => 'Detectar por el título actual'],
                    ['id' => 'title', 'name' => 'Título', 'type' => 'text'],
                    ['id' => 'desc', 'name' => 'Descripción', 'type' => 'textarea'],
                    ['id' => 'image', 'name' => 'Imagen de la tarjeta (opcional)', 'type' => 'single_image'],
                ],
            ],
            ['id' => 'summa_resources_title', 'name' => 'Summa: título de recursos', 'type' => 'text'],
            ['type' => 'heading', 'name' => 'Pie de página'],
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
            ['id' => 'footer_legal', 'name' => 'Pie: texto legal (admite HTML: <a>, <strong>)', 'type' => 'textarea'],
            ['type' => 'heading', 'name' => 'Redes sociales (bloque «Síganos» del pie; URL completa, vacío = no se muestra)'],
            ['id' => 'social_facebook', 'name' => 'Facebook', 'type' => 'url'],
            ['id' => 'social_instagram', 'name' => 'Instagram', 'type' => 'url'],
            ['id' => 'social_spotify', 'name' => 'Spotify', 'type' => 'url'],
            ['id' => 'social_youtube', 'name' => 'YouTube', 'type' => 'url'],
            ['id' => 'social_x', 'name' => 'X', 'type' => 'url'],
            ['id' => 'social_linkedin', 'name' => 'LinkedIn', 'type' => 'url'],
            ['type' => 'heading', 'name' => 'Contacto'],
            ['id' => 'contact_eyebrow', 'name' => 'Contacto: eyebrow', 'type' => 'text'],
            ['id' => 'contact_title', 'name' => 'Contacto: título', 'type' => 'text'],
            ['id' => 'contact_intro', 'name' => 'Contacto: intro', 'type' => 'textarea'],
            ['id' => 'contact_policy', 'name' => 'Contacto: política de convivencia', 'type' => 'textarea'],
            ['type' => 'heading', 'name' => 'Políticas legales (página /politica)'],
            ['id' => 'policy_license', 'name' => 'Licencia de contenido', 'type' => 'wysiwyg'],
            ['id' => 'policy_participation', 'name' => 'Participación y convivencia', 'type' => 'wysiwyg'],
            ['id' => 'policy_privacy', 'name' => 'Privacidad y protección de datos', 'type' => 'wysiwyg'],
        ],
    ];

    return $meta_boxes;
});

// -----------------------------------------------------------------------
// REST bridge: expose the Meta Box values on `page` responses under the
// same `acf` key the frontend adapter expects (see wordpress.ts).
// -----------------------------------------------------------------------
add_action('rest_api_init', function () {
    // Priority 100: must run after ACF's own rest_api_init registration so
    // ours wins the `acf` field on `page` (ACF registers an empty one there
    // since no ACF field group targets `page`).
    register_rest_field('page', 'acf', [
        'get_callback' => function ($post_arr) {
            $post_id = $post_arr['id'];

            if (!function_exists('rwmb_meta')) {
                return new stdClass();
            }

            $simple = function (string $key) use ($post_id) {
                $value = rwmb_meta($key, [], $post_id);
                return is_string($value) ? trim($value) : $value;
            };

            // Sin la extensión MB Group, Meta Box guarda cada fila de un grupo
            // editado en el panel como texto JSON (las del seed son arrays).
            // Al guardar «Ajustes del sitio» el 29-09-2026 eso tumbó esta ruta
            // con un TypeError; aquí se aceptan las dos formas.
            $decode_rows = fn (array $rows) => array_values(array_filter(array_map(
                fn ($row) => is_string($row) ? json_decode($row, true) : $row,
                $rows
            ), 'is_array'));

            $group_list = function (string $key) use ($post_id, $decode_rows) {
                $rows = rwmb_meta($key, ['type' => 'group'], $post_id);
                return is_array($rows) ? $decode_rows($rows) : [];
            };

            $text_list = function (string $key) use ($post_id) {
                $rows = rwmb_meta($key, [], $post_id);
                return is_array($rows) ? array_values(array_filter($rows, fn ($v) => $v !== '' && $v !== null)) : [];
            };

            $footer_columns = array_map(function ($col) use ($decode_rows) {
                return [
                    'title' => $col['title'] ?? '',
                    'links' => isset($col['links']) && is_array($col['links']) ? $decode_rows($col['links']) : [],
                ];
            }, $group_list('footer_columns'));

            // Dentro de un grupo, Meta Box guarda la imagen como ID de adjunto;
            // el frontend espera una URL.
            $summa_areas = array_map(function ($area) {
                $image_id = isset($area['image']) ? (int) $area['image'] : 0;
                $area['image'] = $image_id ? (wp_get_attachment_image_url($image_id, 'medium_large') ?: '') : '';
                return $area;
            }, $group_list('summa_areas'));

            // Campo simple `single_image`: Meta Box guarda el ID del adjunto;
            // el frontend espera una URL (vacío = usa el retrato del código).
            $portrait_id = (int) get_post_meta($post_id, 'author_portrait', true);
            $author_portrait = $portrait_id ? (wp_get_attachment_image_url($portrait_id, 'large') ?: '') : '';

            return [
                'site_name' => $simple('site_name'),
                'roles' => $simple('roles'),
                'tagline' => $simple('tagline'),
                'email' => $simple('email'),
                'license' => $simple('license'),
                'nav_items' => $group_list('nav_items'),
                'home_hero_eyebrow' => $simple('home_hero_eyebrow'),
                'home_hero_title' => $simple('home_hero_title'),
                'home_hero_lead' => $simple('home_hero_lead'),
                'home_featured_title' => $simple('home_featured_title'),
                'home_featured_slug' => $simple('home_featured_slug'),
                'home_image_label' => $simple('home_image_label'),
                'home_news' => $group_list('home_news'),
                'home_stats' => $group_list('home_stats'),
                'home_articles_eyebrow' => $simple('home_articles_eyebrow'),
                'home_publications_eyebrow' => $simple('home_publications_eyebrow'),
                'home_summa_eyebrow' => $simple('home_summa_eyebrow'),
                'home_summa_title' => $simple('home_summa_title'),
                'home_summa_lead' => $simple('home_summa_lead'),
                'home_podcasts_eyebrow' => $simple('home_podcasts_eyebrow'),
                'home_multimedia_eyebrow' => $simple('home_multimedia_eyebrow'),
                'home_newsletter_eyebrow' => $simple('home_newsletter_eyebrow'),
                'home_newsletter_title' => $simple('home_newsletter_title'),
                'home_newsletter_lead' => $simple('home_newsletter_lead'),
                'author_eyebrow' => $simple('author_eyebrow'),
                'author_name' => $simple('author_name'),
                'author_intro' => $text_list('author_intro'),
                'author_stats' => $group_list('author_stats'),
                'author_signature' => $simple('author_signature'),
                'author_portrait' => $author_portrait,
                'author_portrait_label' => $simple('author_portrait_label'),
                'author_articles_cta' => $simple('author_articles_cta'),
                'author_publications_cta' => $simple('author_publications_cta'),
                'summa_eyebrow' => $simple('summa_eyebrow'),
                'summa_title' => $simple('summa_title'),
                'summa_intro' => $simple('summa_intro'),
                'summa_areas' => $summa_areas,
                'summa_resources_title' => $simple('summa_resources_title'),
                'footer_eyebrow' => $simple('footer_eyebrow'),
                'footer_summary' => $simple('footer_summary'),
                'footer_features' => $group_list('footer_features'),
                'footer_columns' => $footer_columns,
                'footer_subscribe_label' => $simple('footer_subscribe_label'),
                'footer_email_label' => $simple('footer_email_label'),
                'footer_legal' => $simple('footer_legal'),
                'social_facebook' => $simple('social_facebook'),
                'social_instagram' => $simple('social_instagram'),
                'social_spotify' => $simple('social_spotify'),
                'social_youtube' => $simple('social_youtube'),
                'social_x' => $simple('social_x'),
                'social_linkedin' => $simple('social_linkedin'),
                'contact_eyebrow' => $simple('contact_eyebrow'),
                'contact_title' => $simple('contact_title'),
                'contact_intro' => $simple('contact_intro'),
                'contact_policy' => $simple('contact_policy'),
                'policy_license' => $simple('policy_license'),
                'policy_participation' => $simple('policy_participation'),
                'policy_privacy' => $simple('policy_privacy'),
            ];
        },
        'schema' => null,
    ]);
}, 100);

// -----------------------------------------------------------------------
// Featured images must stay readable over REST.
//
// An attachment inherits its parent's status. If the image was uploaded
// from another post that is still a draft or sits in the trash, anonymous
// REST reads get a 401, `_embed` drops it and the frontend shows the
// placeholder instead of the image. When the attachment is the featured
// image of something published it is already public on the site, so let
// anyone read it.
// -----------------------------------------------------------------------
add_filter('map_meta_cap', function ($caps, $cap, $user_id, $args) {
    if ($cap !== 'read_post' || empty($args[0])) {
        return $caps;
    }
    $post = get_post($args[0]);
    if (!$post || $post->post_type !== 'attachment') {
        return $caps;
    }
    global $wpdb;
    $featured_in_published = $wpdb->get_var($wpdb->prepare(
        "SELECT 1 FROM {$wpdb->postmeta} m
         JOIN {$wpdb->posts} p ON p.ID = m.post_id
         WHERE m.meta_key = '_thumbnail_id' AND m.meta_value = %s AND p.post_status = 'publish'
         LIMIT 1",
        (string) $post->ID
    ));
    return $featured_in_published ? ['exist'] : $caps;
}, 10, 4);
