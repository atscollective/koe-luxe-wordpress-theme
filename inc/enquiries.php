<?php
/**
 * Backup copy of every website enquiry.
 *
 * The visitor's WhatsApp opens with the enquiry typed out (see assets/js/main.js). At the
 * same moment the form posts here: the enquiry is saved under Dashboard > Enquiries and
 * emailed to the address in Customize > KOE LUXE details, so nothing is lost if the
 * visitor never presses send in WhatsApp.
 */
defined( 'ABSPATH' ) || exit;

add_action( 'init', function () {
	register_post_type( 'koe_enquiry', array(
		'labels'          => array(
			'name'          => 'Enquiries',
			'singular_name' => 'Enquiry',
			'all_items'     => 'All enquiries',
			'edit_item'     => 'Enquiry',
			'search_items'  => 'Search enquiries',
			'not_found'     => 'No enquiries yet',
		),
		'public'          => false,
		'show_ui'         => true,
		'show_in_menu'    => true,
		'show_in_rest'    => false,
		'menu_position'   => 3,
		'menu_icon'       => 'dashicons-email-alt',
		'supports'        => array( 'title', 'editor' ),
		'capability_type' => 'post',
		'capabilities'    => array( 'create_posts' => 'do_not_allow' ),
		'map_meta_cap'    => true,
	) );
} );

add_action( 'rest_api_init', function () {
	register_rest_route( 'koe/v1', '/enquiry', array(
		'methods'             => 'POST',
		'callback'            => 'koe_receive_enquiry',
		'permission_callback' => '__return_true', // public form; protected by honeypot + rate limit below
	) );
} );

/** Form field => label, in the order they appear in the email. */
function koe_enquiry_fields() {
	return array(
		'name'        => 'Name',
		'email'       => 'Email',
		'phone'       => 'Telephone',
		'service'     => 'Service',
		'vehicle'     => 'Vehicle',
		'passengers'  => 'Passengers',
		'date'        => 'Date',
		'time'        => 'Pickup time',
		'pickup'      => 'Pickup',
		'destination' => 'Destination',
		'flight'      => 'Flight number',
		'notes'       => 'Requirements',
		'message'     => 'Message',
	);
}

function koe_receive_enquiry( WP_REST_Request $request ) {
	$p = $request->get_params();

	// Honeypot: bots fill the hidden field. Pretend success so they move on.
	if ( ! empty( $p['company_website'] ) ) {
		return new WP_REST_Response( array( 'ok' => true ), 200 );
	}

	// Simple rate limit: 8 enquiries per IP per hour.
	$ip  = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
	$key = 'koe_rl_' . md5( $ip );
	$hit = (int) get_transient( $key );
	if ( $hit >= 8 ) {
		return new WP_REST_Response( array( 'ok' => false, 'error' => 'Too many enquiries. Please call us instead.' ), 429 );
	}
	set_transient( $key, $hit + 1, HOUR_IN_SECONDS );

	$data = array();
	foreach ( koe_enquiry_fields() as $field => $label ) {
		if ( ! isset( $p[ $field ] ) || '' === trim( (string) $p[ $field ] ) ) {
			continue;
		}
		$value          = in_array( $field, array( 'notes', 'message' ), true ) ? sanitize_textarea_field( $p[ $field ] ) : sanitize_text_field( $p[ $field ] );
		$data[ $field ] = mb_substr( $value, 0, 2000 );
	}
	if ( empty( $data['name'] ) || ( empty( $data['email'] ) && empty( $data['phone'] ) ) ) {
		return new WP_REST_Response( array( 'ok' => false, 'error' => 'Missing name or contact details.' ), 400 );
	}
	if ( ! empty( $data['email'] ) && ! is_email( $data['email'] ) ) {
		unset( $data['email'] );
	}

	$subject = isset( $p['_subject'] ) ? sanitize_text_field( $p['_subject'] ) : 'Website enquiry — ' . $data['name'];
	$summary = isset( $p['_summary'] ) ? sanitize_textarea_field( $p['_summary'] ) : '';
	if ( '' === $summary ) {
		$lines = array();
		foreach ( $data as $field => $value ) {
			$lines[] = koe_enquiry_fields()[ $field ] . ': ' . $value;
		}
		$summary = implode( "\n", $lines );
	}

	$post_id = wp_insert_post( array(
		'post_type'    => 'koe_enquiry',
		'post_status'  => 'private',
		'post_title'   => mb_substr( $subject, 0, 200 ),
		'post_content' => $summary,
	) );
	if ( $post_id && ! is_wp_error( $post_id ) ) {
		foreach ( $data as $field => $value ) {
			update_post_meta( $post_id, '_koe_' . $field, $value );
		}
	}

	$to      = koe_setting( 'email' );
	$body    = $summary . "\n\n—\nThis enquiry came from the website form. The visitor was also sent to WhatsApp with this message ready to send to " . koe_setting( 'whatsapp' ) . ".\nIt is a request, not a booking: please confirm availability and quotation.\nAll enquiries: " . admin_url( 'edit.php?post_type=koe_enquiry' );
	$headers = array();
	if ( ! empty( $data['email'] ) ) {
		$headers[] = 'Reply-To: ' . $data['name'] . ' <' . $data['email'] . '>';
	}
	$mailed = wp_mail( $to, '[Website] ' . $subject, $body, $headers );
	if ( $post_id && ! is_wp_error( $post_id ) ) {
		update_post_meta( $post_id, '_koe_emailed', $mailed ? 'yes' : 'failed' );
	}

	return new WP_REST_Response( array( 'ok' => true ), 200 );
}

/* ---------------------------------------------------------------- admin list columns */
add_filter( 'manage_koe_enquiry_posts_columns', function () {
	return array(
		'cb'          => '<input type="checkbox" />',
		'title'       => 'Enquiry',
		'koe_contact' => 'Contact',
		'koe_when'    => 'Journey date',
		'koe_emailed' => 'Emailed',
		'date'        => 'Received',
	);
} );

add_action( 'manage_koe_enquiry_posts_custom_column', function ( $column, $post_id ) {
	if ( 'koe_contact' === $column ) {
		$phone = get_post_meta( $post_id, '_koe_phone', true );
		$email = get_post_meta( $post_id, '_koe_email', true );
		if ( $phone ) {
			echo '<a href="' . esc_attr( koe_tel_href( $phone ) ) . '">' . esc_html( $phone ) . '</a><br>';
			$wa = preg_replace( '/\D/', '', $phone );
			if ( 0 === strpos( $wa, '0' ) ) {
				$wa = '44' . substr( $wa, 1 );
			}
			echo '<a href="' . esc_url( 'https://wa.me/' . $wa ) . '" target="_blank" rel="noopener">WhatsApp</a><br>';
		}
		if ( $email ) {
			echo '<a href="' . esc_attr( 'mailto:' . $email ) . '">' . esc_html( $email ) . '</a>';
		}
	} elseif ( 'koe_when' === $column ) {
		echo esc_html( trim( get_post_meta( $post_id, '_koe_date', true ) . ' ' . get_post_meta( $post_id, '_koe_time', true ) ) );
	} elseif ( 'koe_emailed' === $column ) {
		$state = get_post_meta( $post_id, '_koe_emailed', true );
		echo 'failed' === $state ? '<span style="color:#b32d2e">Email failed — check mail settings</span>' : esc_html( $state ? 'Yes' : '—' );
	}
}, 10, 2 );
