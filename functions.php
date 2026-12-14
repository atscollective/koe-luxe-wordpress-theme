<?php
/**
 * KOE LUXE theme.
 *
 * Pages are pre-built HTML in /pages (generated from the static site source by
 * tools/make_wp_theme.py). This theme fills in contact details from the Customizer,
 * adds the WordPress head/footer hooks, saves enquiries and sends them by email.
 */
defined( 'ABSPATH' ) || exit;

define( 'KOE_VERSION', '1.1.2' );

require_once __DIR__ . '/inc/settings.php';
require_once __DIR__ . '/inc/render.php';
require_once __DIR__ . '/inc/enquiries.php';
require_once __DIR__ . '/inc/setup.php';

/* ---------------------------------------------------------------- head clean-up
 * The built pages carry their own <title>, description, canonical, robots and
 * structured data, so WordPress's own versions are switched off to avoid duplicates. */
add_action( 'after_setup_theme', function () {
	add_theme_support( 'html5', array( 'script', 'style' ) );
	remove_action( 'wp_head', 'rel_canonical' );
	remove_action( 'wp_head', 'wp_shortlink_wp_head' );
	remove_action( 'wp_head', 'wp_generator' );
	remove_action( 'wp_head', 'rsd_link' );
	remove_action( 'wp_head', 'wlwmanifest_link' );
	remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
	remove_action( 'wp_print_styles', 'print_emoji_styles' );
	remove_filter( 'wp_robots', 'wp_robots_max_image_preview_large' );
} );

// Block-editor styles are not used on the front end.
add_action( 'wp_enqueue_scripts', function () {
	foreach ( array( 'wp-block-library', 'wp-block-library-theme', 'global-styles', 'classic-theme-styles' ) as $handle ) {
		wp_dequeue_style( $handle );
	}
}, 100 );

// Keep the fixed header below the admin bar when logged in.
add_action( 'wp_head', function () {
	if ( is_admin_bar_showing() ) {
		echo "<style>.admin-bar .site-header{top:32px}@media (max-width:782px){.admin-bar .site-header{top:46px}}</style>\n";
	}
} );
