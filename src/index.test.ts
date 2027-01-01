import { describe, expect, test } from '@jest/globals';

import areEqual, {
	areEqual as namedDeepEquality, 
	type EqualCustomizer
} from '.';

class Box { constructor( public value: number ) {} }

class OtherBox { constructor( public value: number ) {} }

describe( 'areEqual(...)', () => {
	test( 'exports default and named function identically', () => {
		expect( areEqual ).toBe( namedDeepEquality );
	} );

	test( 'compares primitives, NaN, +0/-0, null, undefined, and functions', () => {
		expect( areEqual( 1, 1 ) ).toBe( true );
		expect( areEqual( 1, 2 ) ).toBe( false );
		expect( areEqual( +0, -0 ) ).toBe( true );
		expect( areEqual( NaN, NaN ) ).toBe( true );
		expect( areEqual( null, null ) ).toBe( true );
		expect( areEqual( null, undefined ) ).toBe( false );
		expect( areEqual( null, {} ) ).toBe( false );
		expect( areEqual( 'a', 'a' ) ).toBe( true );
		expect( areEqual( 'a', 'b' ) ).toBe( false );

		const fn = () => {};
		expect( areEqual( fn, fn ) ).toBe( true );
		expect( areEqual( fn, () => {} ) ).toBe( false );
	} );

	test( 'compares arrays, nested arrays, sparse arrays, and array mismatches', () => {
		expect( areEqual( [], [] ) ).toBe( true );
		expect( areEqual( [ 1, [ 2, 3 ] ], [ 1, [ 2, 3 ] ] ) ).toBe( true );
		expect( areEqual( [ 1, [ 2, 3 ] ], [ 1, [ 2, 4 ] ] ) ).toBe( false );
		expect( areEqual( [ 1, 2 ], [ 1 ] ) ).toBe( false );
		expect( areEqual( [ 1, 2 ], { 0: 1, 1: 2, length: 2 } ) ).toBe( false );
		expect( areEqual( { 0: 1 }, [ 1 ] ) ).toBe( false );
		// eslint-disable-next-line no-sparse-arrays
		expect( areEqual( [ 1, , 3 ], [ 1, undefined, 3 ] ) ).toBe( true );
	} );

	test( 'compares plain objects, null-prototype objects, and enumerable vs non-enumerable symbol keys', () => {
		expect( areEqual( {}, {} ) ).toBe( true );
		expect( areEqual( { a: 1, b: 2 }, { b: 2, a: 1 } ) ).toBe( true );
		expect( areEqual( { a: 1 }, { a: 1, b: 2 } ) ).toBe( false );
		expect( areEqual( { a: 1 }, { b: 1 } ) ).toBe( false );

		const nullA = Object.assign( Object.create( null ), { x: 10 } );
		const nullB = Object.assign( Object.create( null ), { x: 10 } );
		expect( areEqual( nullA, nullB ) ).toBe( true );

		const symEnum = Symbol( 'enum' );
		const symOther = Symbol( 'other' );
		const symHidden = Symbol( 'hidden' );

		const objA: Record<PropertyKey, any> = { a: 1, [ symEnum ]: { ok: true } };
		const objB: Record<PropertyKey, any> = { a: 1, [ symEnum ]: { ok: true } };
		Object.defineProperty( objA, symHidden, { value: 1, enumerable: false } );
		Object.defineProperty( objB, symHidden, { value: 2, enumerable: false } );

		expect( areEqual( objA, objB ) ).toBe( true );
		expect( areEqual( { [ symEnum ]: 1 }, { [ symOther ]: 1 } ) ).toBe( false );
		expect( areEqual( { [ symEnum ]: 1 }, {} ) ).toBe( false );
	} );

	test( 'compares custom class instances and handles constructor mismatches', () => {
		expect( areEqual( new Box( 5 ), new Box( 5 ) ) ).toBe( true );
		expect( areEqual( new Box( 5 ), new Box( 6 ) ) ).toBe( false );
		expect( areEqual( new Box( 5 ), new OtherBox( 5 ) ) ).toBe( false );
	} );

	test( 'compares string repressions of like values', () => {
		expect( areEqual({}, {}) ).toBe( true );
		expect( areEqual({
			[ Symbol.toStringTag ]: 'Custom'
		}, {}) ).toBe( false );
	} );

	test( 'compares Date, RegExp, Boxed Primitives, Error, and Arguments', () => {
		expect( areEqual( new Date( 1000 ), new Date( 1000 ) ) ).toBe( true );
		expect( areEqual( new Date( 1000 ), new Date( 2000 ) ) ).toBe( false );
		expect( areEqual( new Date( NaN ), new Date( NaN ) ) ).toBe( true );

		expect( areEqual( /abc/gi, /abc/gi ) ).toBe( true );
		expect( areEqual( /abc/g, /abc/i ) ).toBe( false );

		expect( areEqual( new Boolean( true ), new Boolean( true ) ) ).toBe( true );
		expect( areEqual( new Boolean( true ), new Boolean( false ) ) ).toBe( false );
		expect( areEqual( new Number( NaN ), new Number( NaN ) ) ).toBe( true );
		expect( areEqual( new Number( 1 ), new Number( 2 ) ) ).toBe( false );
		expect( areEqual( new String( 'x' ), new String( 'x' ) ) ).toBe( true );
		expect( areEqual( Object( BigInt( 10 ) ), Object( BigInt( 10 ) ) ) ).toBe( true );
		const sharedSym = Symbol( 's' );
		expect( areEqual( Object( sharedSym ), Object( sharedSym ) ) ).toBe( true );

		const err1 = Object.assign( new TypeError( 'fail' ), { code: 400 } );
		const err2 = Object.assign( new TypeError( 'fail' ), { code: 400 } );
		const err3 = Object.assign( new TypeError( 'fail' ), { code: 500 } );
		const err4 = new TypeError( 'other' );
		expect( areEqual( err1, err2 ) ).toBe( true );
		expect( areEqual( err1, err3 ) ).toBe( false );
		expect( areEqual( err1, err4 ) ).toBe( false );

		function getArgs( ..._a: Array<any> ) {
			return arguments;
		}
		expect( areEqual( getArgs( 1, { a: 2 } ), getArgs( 1, { a: 2 } ) ) ).toBe( true );
		expect( areEqual( getArgs( 1, { a: 2 } ), getArgs( 1, { a: 3 } ) ) ).toBe( false );
		expect( areEqual( getArgs( 1 ), { 0: 1 } ) ).toBe( false );
	} );

	test( 'compares Set and Map including deep object items and keys', () => {
		expect( areEqual( new Set(), new Set() ) ).toBe( true );
		expect( areEqual( new Set( [ 1, 2 ] ), new Set( [ 1 ] ) ) ).toBe( false );
		expect( areEqual( new Set( [ 1, { a: 2 } ] ), new Set( [ { a: 2 }, 1 ] ) ) ).toBe( true );
		expect( areEqual( new Set( [ { a: 2 } ] ), new Set( [ { a: 3 } ] ) ) ).toBe( false );

		expect( areEqual( new Map(), new Map() ) ).toBe( true );
		expect( areEqual( new Map( [ [ 'a', 1 ] ] ), new Map() ) ).toBe( false );
		expect( areEqual( new Map( [ [ 'a', 1 ] ] ), new Map( [ [ 'a', 2 ] ] ) ) ).toBe( false );
		expect(
			areEqual(
				new Map<any, any>( [ [ { id: 1 }, { val: 'x' } ] ] ),
				new Map<any, any>( [ [ { id: 1 }, { val: 'x' } ] ] )
			)
		).toBe( true );
		expect(
			areEqual(
				new Map<any, any>( [ [ { id: 1 }, { val: 'x' } ] ] ),
				new Map<any, any>( [ [ { id: 1 }, { val: 'y' } ] ] )
			)
		).toBe( false );
	} );

	test( 'compares ArrayBuffer, SharedArrayBuffer, DataView, and TypedArrays (aligned, tail bytes, and unaligned)', () => {
		const ab1 = new Uint8Array( [ 1, 2, 3, 4, 5 ] ).buffer;
		const ab2 = new Uint8Array( [ 1, 2, 3, 4, 5 ] ).buffer;
		const abDiffTail = new Uint8Array( [ 1, 2, 3, 4, 9 ] ).buffer;
		const abDiffWord = new Uint8Array( [ 1, 9, 3, 4, 5 ] ).buffer;
		const abShort = new Uint8Array( [ 1, 2 ] ).buffer;

		expect( areEqual( ab1, ab1 ) ).toBe( true );
		expect( areEqual( ab1, ab2 ) ).toBe( true );
		expect( areEqual( ab1, abDiffTail ) ).toBe( false );
		expect( areEqual( ab1, abDiffWord ) ).toBe( false );
		expect( areEqual( ab1, abShort ) ).toBe( false );

		// Exact 4-byte multiple (tailStart === byteLength)
		const exact4A = new Uint8Array( [ 10, 20, 30, 40 ] );
		const exact4B = new Uint8Array( [ 10, 20, 30, 40 ] );
		expect( areEqual( exact4A, exact4B ) ).toBe( true );

		// Unaligned DataView offsets
		const dv1 = new DataView( ab1, 1, 3 );
		const dv2 = new DataView( ab2, 1, 3 );
		const dvDiff = new DataView( abDiffWord, 1, 3 );
		expect( areEqual( dv1, dv2 ) ).toBe( true );
		expect( areEqual( dv1, dvDiff ) ).toBe( false );

		const sab1 = new SharedArrayBuffer( 4 );
		const sab2 = new SharedArrayBuffer( 4 );
		new Uint8Array( sab1 ).set([ 7, 8, 9, 10 ]);
		new Uint8Array( sab2 ).set([ 7, 8, 9, 10 ]);
		expect( areEqual( sab1, sab2 ) ).toBe( true );
	} );

	test( 'recognizes the idempotence of two view instances sharing same buffer', () => {
		const sharedView = new Uint8Array([ 1, 2, 3, 4 ]);
		expect( areEqual(
			new Uint8Array( sharedView.buffer ),
			sharedView
		) ).toBe( true );
	} );

	test( 'covers Symbol.toStringTag mismatch and shared-buffer TypedArray views', () => {
		expect( areEqual({
			[ Symbol.toStringTag ]: 'Custom'
		}, {}) ).toBe( false );

		const sharedBuf = new Uint8Array([ 1, 2, 3, 4 ]).buffer;

		expect( areEqual(
			new Uint8Array( sharedBuf ),
			new Uint8Array( sharedBuf )
		) ).toBe( true );
	} );


	test( 'handles circular references cleanly across shallow and deep graphs', () => {
		const cycA: Record<string, any> = { name: 'node' };
		cycA.self = cycA;
		cycA.arr = [ cycA ];
		cycA.set = new Set( [ cycA ] );
		cycA.map = new Map( [ [ 'ref', cycA ] ] );

		const cycB: Record<string, any> = { name: 'node' };
		cycB.self = cycB;
		cycB.arr = [ cycB ];
		cycB.set = new Set( [ cycB ] );
		cycB.map = new Map( [ [ 'ref', cycB ] ] );

		expect( areEqual( cycA, cycB ) ).toBe( true );
	} );

	test( 'supports optional EqualCustomizer callback', () => {
		const ignoreTimestamp: EqualCustomizer = ( a, b, key ) => {
			if ( key === 'updatedAt' ) { return true }
			return undefined;
		};

		expect(
			areEqual(
				{ id: 1, updatedAt: 100 },
				{ id: 1, updatedAt: 999 },
				ignoreTimestamp
			)
		).toBe( true );
	} );
} );
