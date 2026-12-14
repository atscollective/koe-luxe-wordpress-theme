<?php
/**
 * On activation: create the site's pages, set the home page and pretty permalinks.
 * Also: send the old site's retired addresses to their new pages.
 */
defined( 'ABSPATH' ) || exit;

function koe_create_pages() {
	$titles  = require __DIR__ . '/pages.php';
	$created = 0;
	$notice  = 'The design of this page is built into the KOE LUXE theme. Text changes are made in the theme files, not here.';

	foreach ( $titles as $slug => $title ) {
		$existing = get_page_by_path( $slug, OBJECT, 'page' );
		if ( $existing ) {
			if ( 'publish' !== $existing->post_status ) { // e.g. WordPress's own draft "Privacy Policy" page
				wp_update_post( array( 'ID' => $existing->ID, 'post_status' => 'publish' ) );
			}
			continue;
		}
		wp_insert_post( array(
			'post_type'    => 'page',
			'post_status'  => 'publish',
			'post_title'   => $title,
			'post_name'    => $slug,
			'post_content' => $notice,
		) );
		$created++;
	}

	$home = get_page_by_path( 'home', OBJECT, 'page' );
	if ( ! $home ) {
		$home_id = wp_insert_post( array(
			'post_type'    => 'page',
			'post_status'  => 'publish',
			'post_title'   => 'Home',
			'post_name'    => 'home',
			'post_content' => $notice,
		) );
		$created++;
	} else {
		$home_id = $home->ID;
	}
	update_option( 'show_on_front', 'page' );
	update_option( 'page_on_front', (int) $home_id );

	if ( '' === get_option( 'permalink_structure' ) ) {
		update_option( 'permalink_structure', '/%postname%/' );
	}
	flush_rewrite_rules();
	set_transient( 'koe_activated', $created, 60 );
}
add_action( 'after_switch_theme', 'koe_create_pages' );

/* After a theme update that adds pages (e.g. a new vehicle), create them the next time an admin
   opens the dashboard — re-uploading an active theme does not fire after_switch_theme. */
add_action( 'admin_init', function () {
	$sig = md5( serialize( require __DIR__ . '/pages.php' ) );
	if ( get_option( 'koe_pages_sig' ) === $sig || ! current_user_can( 'manage_options' ) ) {
		return;
	}
	koe_create_pages();
	update_option( 'koe_pages_sig', $sig );
} );

add_action( 'admin_notices', function () {
	$created = get_transient( 'koe_activated' );
	if ( false === $created ) {
		return;
	}
	delete_transient( 'koe_activated' );
	printf(
		'<div class="notice notice-success is-dismissible"><p><strong>KOE LUXE theme is ready.</strong> %s Check the phone, email and WhatsApp number under <a href="%s">Appearance &rarr; Customize &rarr; KOE LUXE details</a>. Website enquiries appear under <a href="%s">Enquiries</a>.</p></div>',
		esc_html( $created ? sprintf( '%d pages were created and the home page has been set.', $created ) : 'All pages already existed; the home page has been set.' ),
		esc_url( admin_url( 'customize.php?autofocus[section]=koe_details' ) ),
		esc_url( admin_url( 'edit.php?post_type=koe_enquiry' ) )
	);
} );

/* Retired addresses from the old website (301 = moved permanently). */
add_action( 'template_redirect', function () {
	if ( ! is_404() ) {
		return;
	}
	$path      = trim( (string) wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '', PHP_URL_PATH ), '/' );
	$base      = trim( (string) wp_parse_url( home_url(), PHP_URL_PATH ), '/' ); // WordPress installed in a subfolder
	if ( '' !== $base && 0 === strpos( $path, $base . '/' ) ) {
		$path = substr( $path, strlen( $base ) + 1 );
	}
	$redirects = require __DIR__ . '/redirects.php';
	if ( isset( $redirects[ $path ] ) ) {
		wp_safe_redirect( home_url( $redirects[ $path ] ), 301 );
		exit;
	}
} );
