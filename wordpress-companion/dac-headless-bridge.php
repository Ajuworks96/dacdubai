<?php
/**
 * Plugin Name: DAC Dubai Headless WordPress Bridge
 * Description: Exposes Elementor page CSS, Unlimited Elements tables, Project CPT metadata/galleries, navigation, and CORS headers for the DAC Dubai React.js frontend.
 * Version: 1.0.0
 * Author: DAC Dubai
 */

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Enable CORS and handle preflight OPTIONS cleanly for headless React frontend requests.
 */
add_action('init', function () {
    if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        $req_uri = $_SERVER['REQUEST_URI'] ?? '';
        if (strpos($req_uri, '/wp-json/') !== false) {
            $origin = function_exists('get_http_origin') ? get_http_origin() : ($_SERVER['HTTP_ORIGIN'] ?? '');
            header('Access-Control-Allow-Origin: ' . ($origin ? esc_url_raw($origin) : '*'));
            if ($origin) {
                header('Access-Control-Allow-Credentials: true');
                header('Vary: Origin');
            }
            header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
            header('Access-Control-Allow-Headers: Authorization, Content-Type, X-WP-Nonce');
            status_header(200);
            exit;
        }
    }
}, 1);

add_action('rest_api_init', function () {
    remove_filter('rest_pre_serve_request', 'rest_send_cors_headers');
    add_filter('rest_pre_serve_request', function ($value) {
        $origin = get_http_origin();
        if ($origin) {
            header('Access-Control-Allow-Origin: ' . esc_url_raw($origin));
            header('Access-Control-Allow-Credentials: true');
            header('Vary: Origin');
        } else {
            header('Access-Control-Allow-Origin: *');
        }
        header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
        header('Access-Control-Allow-Headers: Authorization, Content-Type, X-WP-Nonce');
        header('Access-Control-Expose-Headers: X-WP-Total, X-WP-TotalPages, Link');
        return $value;
    });
}, 15);

/**
 * Register REST fields on `page` and `project` so React gets Elementor CSS + ACF/meta automatically.
 */
add_action('rest_api_init', function () {
    register_rest_field(['page', 'post', 'project'], 'dac_elementor_css', [
        'get_callback' => function ($object) {
            $id = (int) $object['id'];
            $upload = wp_upload_dir();
            $rel = '/elementor/css/post-' . $id . '.css';
            $abs = $upload['basedir'] . $rel;
            $url = file_exists($abs) ? $upload['baseurl'] . $rel . '?ver=' . filemtime($abs) : null;
            return [
                'post_css_url' => $url,
                'kit_css_url'  => file_exists($upload['basedir'] . '/elementor/css/post-5.css')
                    ? $upload['baseurl'] . '/elementor/css/post-5.css'
                    : null,
            ];
        },
        'schema' => null,
    ]);

    register_rest_field('page', 'dac_ue_tables', [
        'get_callback' => function ($object) {
            $raw = get_post_meta((int) $object['id'], '_elementor_data', true);
            if (!$raw) {
                return [];
            }
            $data = json_decode($raw, true);
            if (!is_array($data)) {
                return [];
            }
            $tables = [];
            dac_collect_ue_tables($data, $tables);
            return $tables;
        },
        'schema' => null,
    ]);

    register_rest_field('project', 'dac_project_meta', [
        'get_callback' => function ($object) {
            $id = (int) $object['id'];
            $acf = function_exists('get_fields') ? get_fields($id) : [];
            $meta = get_post_meta($id);
            $featured_url = get_the_post_thumbnail_url($id, 'large');
            $rendered = '';
            if (class_exists('\Elementor\Plugin')) {
                $rendered = \Elementor\Plugin::instance()->frontend->get_builder_content_for_display($id);
            }
            return [
                'acf'           => $acf ?: new stdClass(),
                'meta'          => $meta,
                'featured_url'  => $featured_url ?: '',
                'rendered_html' => $rendered,
            ];
        },
        'schema' => null,
    ]);

    register_rest_route('dac/v1', '/site-data', [
        'methods'             => 'GET',
        'permission_callback' => '__return_true',
        'callback'            => function () {
            $upload = wp_upload_dir();
            $header_html = '';
            $footer_html = '';
            if (class_exists('\Elementor\Plugin')) {
                $header_html = \Elementor\Plugin::instance()->frontend->get_builder_content_for_display(1355);
                $footer_html = \Elementor\Plugin::instance()->frontend->get_builder_content_for_display(1386);
            }
            return rest_ensure_response([
                'name'        => get_bloginfo('name'),
                'description' => get_bloginfo('description'),
                'url'         => home_url('/'),
                'header_html' => $header_html,
                'footer_html' => $footer_html,
                'css'         => [
                    'kit'    => $upload['baseurl'] . '/elementor/css/post-5.css',
                    'header' => $upload['baseurl'] . '/elementor/css/post-1355.css',
                    'footer' => $upload['baseurl'] . '/elementor/css/post-1386.css',
                ],
            ]);
        },
    ]);
});

/**
 * Recursively walk Elementor JSON tree to extract Unlimited Elements `ue_table` widget items.
 */
function dac_collect_ue_tables($elements, &$tables) {
    foreach ($elements as $el) {
        if (!is_array($el)) {
            continue;
        }
        if (isset($el['widgetType']) && $el['widgetType'] === 'ucaddon_ue_table') {
            $id = $el['id'] ?? '';
            $items = $el['settings']['items'] ?? [];
            $headers = [];
            $rows = [];
            $current_row = null;
            foreach ($items as $item) {
                $type = $item['item_type'] ?? '';
                if ($type === 'header') {
                    $headers[] = $item['header_value'] ?? ($item['title'] ?? '');
                } elseif ($type === 'row') {
                    $current_row = [];
                    $rows[] = &$current_row;
                } elseif ($type === 'column') {
                    if ($current_row === null) {
                        $current_row = [];
                        $rows[] = &$current_row;
                    }
                    $current_row[] = [
                        'text'  => $item['column_editor'] ?? ($item['column_text'] ?? ($item['title'] ?? '')),
                        'image' => $item['column_image']['url'] ?? '',
                    ];
                }
            }
            unset($current_row);
            $tables['uc_ue_table_elementor_' . $id] = [
                'widgetId' => 'uc_ue_table_elementor_' . $id,
                'headers'  => $headers,
                'rows'     => $rows,
            ];
        }
        if (!empty($el['elements']) && is_array($el['elements'])) {
            dac_collect_ue_tables($el['elements'], $tables);
        }
    }
}
