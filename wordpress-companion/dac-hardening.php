<?php
/**
 * DAC Security Hardening Must-Use Plugin
 *
 * Upload to Hostinger: wp-content/mu-plugins/dac-hardening.php
 * Implements audit findings H1, H2, M4 from the December 2026 Security Audit:
 * - Hide WordPress version meta and generator strings
 * - Disable XML-RPC and remove X-Pingback header
 * - Strip admin usernames/author URLs from oEmbed responses
 * - Block ?author=N enumeration queries on frontend
 * - Require login for /wp-json/wp/v2/users endpoint
 * - Strip X-Powered-By PHP disclosure header when permitted by PHP SAPI
 */

if (!defined('ABSPATH')) {
    exit;
}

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
