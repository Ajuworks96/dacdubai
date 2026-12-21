<?php
/**
 * Plugin Name: DAC Dubai Headless WordPress Bridge
 * Description: Connects WordPress Admin (Pages, Projects, Blogs, Unlimited Elements tables, Media, SEO, and Contact Inquiries) to the DAC Dubai React.js frontend with CORS & audit security hardening.
 * Version: 1.2.0
 * Author: DAC Dubai
 */

if (!defined('ABSPATH')) {
    exit;
}

// Baseline WordPress hardening (H1, H2, M4) even when mu-plugin is not installed separately
remove_action('wp_head', 'wp_generator');
add_filter('the_generator', '__return_empty_string');
add_filter('xmlrpc_enabled', '__return_false');
add_filter('wp_headers', function ($headers) {
    unset($headers['X-Pingback'], $headers['x-pingback'], $headers['X-Powered-By']);
    return $headers;
});
add_action('send_headers', function () {
    if (function_exists('header_remove')) {
        @header_remove('X-Powered-By');
    }
});
add_filter('oembed_response_data', function ($data) {
    unset($data['author_name'], $data['author_url']);
    return $data;
});
add_action('template_redirect', function () {
    if (!is_admin() && isset($_GET['author'])) {
        wp_die('Forbidden', 'Forbidden', ['response' => 403]);
    }
});
add_filter('rest_endpoints', function ($endpoints) {
    if (!is_user_logged_in()) {
        unset($endpoints['/wp/v2/users'], $endpoints['/wp/v2/users/(?P<id>[\d]+)']);
    }
    return $endpoints;
});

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

    // Store React Contact Us form submissions directly inside WP Admin -> Lead Inquiries
    register_post_type('dac_inquiry', [
        'labels' => [
            'name'          => 'Lead Inquiries',
            'singular_name' => 'Lead Inquiry',
            'menu_name'     => 'Lead Inquiries',
        ],
        'public'              => false,
        'show_ui'             => true,
        'show_in_menu'        => true,
        'menu_icon'           => 'dashicons-email-alt',
        'supports'            => ['title', 'editor', 'custom-fields'],
        'capability_type'     => 'post',
        'map_meta_cap'        => true,
    ]);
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
 * Register REST fields and headless endpoints for React frontend.
 */
add_action('rest_api_init', function () {
    register_rest_field(['page', 'post', 'project'], 'dac_seo', [
        'get_callback' => function ($object) {
            $id = (int) $object['id'];
            $title =
                get_post_meta($id, '_yoast_wpseo_title', true) ?:
                get_post_meta($id, 'rank_math_title', true) ?:
                get_post_meta($id, '_aioseo_title', true) ?:
                get_the_title($id);
            $desc =
                get_post_meta($id, '_yoast_wpseo_metadesc', true) ?:
                get_post_meta($id, 'rank_math_description', true) ?:
                get_post_meta($id, '_aioseo_description', true) ?:
                wp_strip_all_tags(get_the_excerpt($id));
            $og_img =
                get_post_meta($id, '_yoast_wpseo_opengraph-image', true) ?:
                get_post_meta($id, 'rank_math_facebook_image', true) ?:
                get_the_post_thumbnail_url($id, 'large') ?:
                '';
            $canonical =
                get_post_meta($id, '_yoast_wpseo_canonical', true) ?:
                get_post_meta($id, 'rank_math_canonical_url', true) ?:
                '';
            $yoast_noindex = get_post_meta($id, '_yoast_wpseo_meta-robots-noindex', true);
            $rm_robots = get_post_meta($id, 'rank_math_robots', true);
            $noindex = ($yoast_noindex === '1') || (is_array($rm_robots) && in_array('noindex', $rm_robots, true));

            return [
                'title'       => html_entity_decode(wp_strip_all_tags((string) $title), ENT_QUOTES, 'UTF-8'),
                'description' => html_entity_decode(wp_strip_all_tags((string) $desc), ENT_QUOTES, 'UTF-8'),
                'og_image'    => (string) $og_img,
                'canonical'   => (string) $canonical,
                'noindex'     => (bool) $noindex,
            ];
        },
        'schema' => null,
    ]);

    register_rest_route('dac/v1', '/sitemap', [
        'methods'             => 'GET',
        'permission_callback' => '__return_true',
        'callback'            => function () {
            $items = [];
            foreach (['page', 'project', 'post'] as $pt) {
                $posts = get_posts([
                    'post_type'      => $pt,
                    'post_status'    => 'publish',
                    'posts_per_page' => 200,
                ]);
                foreach ($posts as $p) {
                    $prefix = $pt === 'project' ? '/project/' : ($pt === 'post' ? '/blogs/' : '/');
                    $items[] = [
                        'type'     => $pt,
                        'slug'     => $p->post_name,
                        'path'     => $p->post_name === 'home' ? '/' : $prefix . $p->post_name . '/',
                        'modified' => get_post_modified_time('c', true, $p),
                    ];
                }
            }
            return rest_ensure_response($items);
        },
    ]);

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
            $attached = get_attached_media('image', $id);
            $attachments = [];
            if (is_array($attached)) {
                foreach ($attached as $media_post) {
                    $src = wp_get_attachment_image_url($media_post->ID, 'large');
                    if ($src) {
                        $attachments[] = $src;
                    }
                }
            }
            return [
                'acf'           => $acf ?: new stdClass(),
                'meta'          => $meta,
                'featured_url'  => $featured_url ?: '',
                'attachments'   => $attachments,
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
                'bridge_active' => true,
                'version'       => '1.2.0',
                'name'          => get_bloginfo('name'),
                'description'   => get_bloginfo('description'),
                'url'           => home_url('/'),
                'header_html'   => $header_html,
                'footer_html'   => $footer_html,
                'css'           => [
                    'kit'    => $upload['baseurl'] . '/elementor/css/post-5.css',
                    'header' => $upload['baseurl'] . '/elementor/css/post-1355.css',
                    'footer' => $upload['baseurl'] . '/elementor/css/post-1386.css',
                ],
            ]);
        },
    ]);

    register_rest_route('dac/v1', '/contact', [
        'methods'             => 'POST',
        'permission_callback' => '__return_true',
        'callback'            => function ($request) {
            $params = $request->get_json_params();
            if (!is_array($params)) {
                $params = $request->get_params();
            }

            // Honeypot field check & basic per-IP transient rate limit (max 5 inquiries / 10 min)
            if (!empty($params['website']) || !empty($params['company_url'])) {
                return rest_ensure_response(['ok' => true, 'message' => 'Received.']);
            }
            $ip = sanitize_text_field($_SERVER['REMOTE_ADDR'] ?? 'unknown');
            $rate_key = 'dac_contact_rl_' . md5($ip);
            $attempts = (int) get_transient($rate_key);
            if ($attempts >= 5) {
                return new WP_Error('rate_limited', 'Too many requests. Please wait a few minutes before submitting again.', ['status' => 429]);
            }
            set_transient($rate_key, $attempts + 1, 10 * MINUTE_IN_SECONDS);

            $name    = sanitize_text_field($params['name'] ?? '');
            $phone   = sanitize_text_field($params['phone'] ?? '');
            $email   = sanitize_email($params['email'] ?? '');
            $service = sanitize_text_field($params['service'] ?? 'General LED Display Inquiry');
            $message = sanitize_textarea_field($params['message'] ?? '');

            if ($name === '' || $email === '' || !is_email($email)) {
                return new WP_Error('invalid_inquiry', 'Please enter a valid name and email address.', ['status' => 400]);
            }

            $body = sprintf(
                "Name: %s\nPhone / WhatsApp: %s\nEmail: %s\nService: %s\n\nMessage:\n%s\n",
                $name,
                $phone,
                $email,
                $service,
                $message
            );

            $post_id = wp_insert_post([
                'post_type'    => 'dac_inquiry',
                'post_status'  => 'publish',
                'post_title'   => sprintf('%s — %s', $name, $service),
                'post_content' => $body,
                'meta_input'   => [
                    '_dac_name'    => $name,
                    '_dac_phone'   => $phone,
                    '_dac_email'   => $email,
                    '_dac_service' => $service,
                ],
            ]);

            if (is_wp_error($post_id)) {
                return new WP_Error('save_failed', 'Unable to save inquiry in WordPress.', ['status' => 500]);
            }

            $recipients = array_unique(array_filter(['sales@dacdubai.com', get_option('admin_email')]));
            wp_mail(
                $recipients,
                sprintf('[DAC Dubai Website] New Inquiry from %s (%s)', $name, $service),
                $body,
                ['Reply-To: ' . $name . ' <' . $email . '>']
            );

            return rest_ensure_response([
                'ok'      => true,
                'id'      => $post_id,
                'message' => 'Inquiry saved to WordPress successfully.',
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
