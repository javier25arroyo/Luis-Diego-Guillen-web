<?php
// Comprueba el registro del CPT y sus campos sin base de datos ni WordPress activo.
define('ABSPATH', __DIR__);
$hooks = [];
$post_types = [];
$groups = [];
function add_action($name, $callback, ...$args) { $GLOBALS['hooks'][$name][] = $callback; }
function add_filter($name, $callback, ...$args) { add_action($name, $callback); }
function register_post_type($slug, $args) { $GLOBALS['post_types'][$slug] = $args; }
function acf_add_local_field_group($args) { $GLOBALS['groups'][$args['key']] = $args; }
function check($condition, $message) {
    if (!$condition) { fwrite(STDERR, "FAIL: $message\n"); exit(1); }
}
require __DIR__ . '/../../wordpress-config/mu-plugins/site-content.php';
foreach ($hooks['init'] as $callback) { $callback(); }
foreach ($hooks['acf/init'] as $callback) { $callback(); }
$cpt = $post_types['recurso'] ?? [];
check(($cpt['labels']['name'] ?? '') === 'Recursos y bibliotecas', 'Menú independiente');
check(($cpt['rest_base'] ?? '') === 'recurso' && $cpt['show_in_rest'], 'REST público');
check(in_array('editor', $cpt['supports']) && in_array('thumbnail', $cpt['supports']), 'Editor e imagen');
check(isset($post_types['summa']), 'Summa conserva su propio CPT');
check(!in_array('page-attributes', $cpt['supports']), 'Orden solo en publicaciones y reseñas');
$request = fn(array $query) => new class($query) { function __construct(private array $q) {} function get_query_params() { return $this->q; } };
foreach (['publicacion', 'resena'] as $type) {
    check(in_array('page-attributes', $post_types[$type]['supports']), "$type tiene campo Orden");
    $order = $hooks["rest_{$type}_query"][0];
    check($order(['orderby' => 'date'], $request([]))['orderby'] === ['menu_order' => 'ASC', 'date' => 'DESC'], "$type: orden del cliente, luego fecha");
    check($order(['orderby' => 'title'], $request(['orderby' => 'title']))['orderby'] === 'title', "$type: orderby explícito se respeta");
}
$group = $groups['group_recurso'] ?? [];
check(($group['location'][0][0]['value'] ?? '') === 'recurso', 'Campos solo de recurso');
$category = $group['fields'][0] ?? [];
check(($category['name'] ?? '') === 'category' && $category['required'], 'Área obligatoria');
check(count($category['choices'] ?? []) === 4 && $group['show_in_rest'], 'Cuatro áreas en ACF REST');
$boxes = [];
foreach ($hooks['rwmb_meta_boxes'] as $callback) { $boxes = $callback($boxes); }
$fields = $boxes[0]['fields'];
$areas = array_values(array_filter($fields, fn($field) => ($field['id'] ?? '') === 'summa_areas'))[0];
$slug = array_values(array_filter($areas['fields'], fn($field) => $field['id'] === 'slug'))[0];
check($slug['options'] === $category['choices'], 'Tarjetas y publicaciones comparten las mismas áreas');
echo "OK: CPT propio, editor, REST, cuatro áreas y enlaces estables.\n";
