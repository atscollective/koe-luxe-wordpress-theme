<?php
/**
 * Outputs a pre-built page from /pages with the placeholders filled in.
 */
defined( 'ABSPATH' ) || exit;

function koe_capture( $callback ) {
	ob_start();
	call_user_func( $callback );
	return ob_get_clean();
}

/**
 * @param string $slug  File in /pages without .html (e.g. "about", "index", "404", "_generic").
 * @param array  $extra Extra placeholder => value pairs (used by the generic template).
 */
function koe_render( $slug, $extra = array() ) {
	$file = get_theme_file_path( 'pages/' . $slug . '.html' );
	if ( ! is_readable( $file ) ) {
		$file = get_theme_file_path( 'pages/_generic.html' );
	}
	$html = file_get_contents( $file ); // phpcs:ignore WordPress.WP.AlternativeFunctions

	$phone    = koe_setting( 'phone' );
	$landline = koe_setting( 'landline' );
	$email    = koe_setting( 'email' );
	$config   = array(
		'whatsapp'     => koe_whatsapp_digits(),
		'formEndpoint' => esc_url_raw( rest_url( 'koe/v1/enquiry' ) ),
		'enquiryEmail' => $email,
		'phoneDisplay' => $phone,
		'phoneHref'    => koe_tel_href( $phone ),
	);
	$home = untrailingslashit( home_url() );

	$map = array(
		'%%assets%%'        => esc_url( get_template_directory_uri() . '/assets' ),
		'%%home%%'          => esc_url( $home ),
		'%%site%%'          => esc_url( $home ),
		'%%ver%%'           => KOE_VERSION,
		'%%year%%'          => gmdate( 'Y' ),
		'%%phone%%'         => esc_html( $phone ),
		'%%phone_href%%'    => esc_attr( koe_tel_href( $phone ) ),
		'%%phone_e164%%'    => esc_attr( substr( koe_tel_href( $phone ), 4 ) ),
		'%%landline%%'      => esc_html( $landline ),
		'%%landline_href%%' => esc_attr( koe_tel_href( $landline ) ),
		'%%email%%'         => esc_html( $email ),
		'%%instagram%%'     => esc_url( koe_setting( 'instagram' ) ),
		'%%config%%'        => '<script>window.KOE_CONFIG = ' . wp_json_encode( $config ) . ';</script>',
		'%%wpbody%%'        => is_admin_bar_showing() ? 'admin-bar' : '',
		'%%wp_head%%'       => koe_capture( 'wp_head' ),
		'%%wp_body_open%%'  => koe_capture( 'wp_body_open' ),
		'%%wp_footer%%'     => koe_capture( 'wp_footer' ),
	);
	echo strtr( $html, array_merge( $map, $extra ) ); // phpcs:ignore WordPress.Security.EscapeOutput -- built HTML, values escaped above
}

/** Pages that have a built-in design are matched by slug; anything else uses the plain template. */
function koe_render_current_page() {
	$post = get_queried_object();
	$slug = $post instanceof WP_Post ? $post->post_name : '';
	if ( $slug && 0 !== strpos( $slug, '_' ) && is_readable( get_theme_file_path( 'pages/' . $slug . '.html' ) ) ) {
		koe_render( $slug );
		return;
	}
	koe_render_generic();
}

function koe_render_generic() {
	$title   = is_singular() ? single_post_title( '', false ) : wp_get_document_title();
	$content = '';
	if ( have_posts() ) {
		ob_start();
		while ( have_posts() ) {
			the_post();
			if ( ! is_singular() ) {
				echo '<h2><a href="' . esc_url( get_permalink() ) . '">' . esc_html( get_the_title() ) . '</a></h2>';
				the_excerpt();
			} else {
				the_content();
			}
		}
		$content = ob_get_clean();
	}
	koe_render( '_generic', array(
		'%%doc_title%%'   => esc_html( $title . ' | KOE LUXE' ),
		'%%doc_desc%%'    => esc_attr( wp_strip_all_tags( get_bloginfo( 'description' ) ) ),
		'%%doc_url%%'     => esc_url( is_singular() ? get_permalink() : home_url( add_query_arg( array() ) ) ),
		'%%doc_heading%%' => esc_html( $title ),
		'%%doc_content%%' => $content,
	) );
}
