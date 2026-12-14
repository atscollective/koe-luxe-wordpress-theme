<?php
/**
 * Business details, editable under Appearance > Customize > KOE LUXE details.
 */
defined( 'ABSPATH' ) || exit;

function koe_defaults() {
	return array(
		'phone'     => '+44 7777 635978',
		'landline'  => '020 3488 2031',
		'email'     => 'info@koeluxe.co.uk',
		'whatsapp'  => '+44 7777 635978',
		'instagram' => 'https://www.instagram.com/koe_luxe/',
	);
}

function koe_setting( $key ) {
	$defaults = koe_defaults();
	$value    = get_theme_mod( 'koe_' . $key, $defaults[ $key ] );
	return '' === trim( (string) $value ) ? $defaults[ $key ] : trim( (string) $value );
}

/** UK display number -> tel:+44... link. */
function koe_tel_href( $number ) {
	$digits = preg_replace( '/[^0-9+]/', '', $number );
	if ( 0 === strpos( $digits, '0' ) ) {
		$digits = '+44' . substr( $digits, 1 );
	}
	return 'tel:' . $digits;
}

/** Digits only, international format, for wa.me links (07777... -> 447777...). */
function koe_whatsapp_digits() {
	$digits = preg_replace( '/\D/', '', koe_setting( 'whatsapp' ) );
	if ( 0 === strpos( $digits, '0' ) ) {
		$digits = '44' . substr( $digits, 1 );
	}
	return $digits;
}

add_action( 'customize_register', function ( $wp_customize ) {
	$wp_customize->add_section( 'koe_details', array(
		'title'       => 'KOE LUXE details',
		'description' => 'Shown across the whole website. Enquiry forms open WhatsApp to the WhatsApp number; a copy of every enquiry is saved under Enquiries and emailed to the email address.',
		'priority'    => 30,
	) );
	$fields = array(
		'phone'     => array( 'Mobile number (shown on the site)', 'sanitize_text_field' ),
		'landline'  => array( 'Landline', 'sanitize_text_field' ),
		'email'     => array( 'Email address (enquiry copies go here)', 'sanitize_email' ),
		'whatsapp'  => array( 'WhatsApp number for enquiries', 'sanitize_text_field' ),
		'instagram' => array( 'Instagram link', 'esc_url_raw' ),
	);
	$defaults = koe_defaults();
	foreach ( $fields as $key => $field ) {
		$wp_customize->add_setting( 'koe_' . $key, array(
			'default'           => $defaults[ $key ],
			'sanitize_callback' => $field[1],
		) );
		$wp_customize->add_control( 'koe_' . $key, array(
			'label'   => $field[0],
			'section' => 'koe_details',
			'type'    => 'email' === $key ? 'email' : ( 'instagram' === $key ? 'url' : 'text' ),
		) );
	}
} );
