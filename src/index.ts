/**
 * Custom comparison callback invoked at each node during `isDeepEqual(a, b, customizer)`.
 * Return `true` or `false` to short-circuit comparison for the current pair,
 * or `undefined` to fall back to default structural equality.
 *
 * @param aValue - Current value from the first (`a`) input at `key`.
 * @param bValue - Current value from the second (`b`) input at `key`.
 * @param key - Property name, array index, symbol, or `Map` key for this entry (`undefined` at root or inside `Set`).
 * @param aParent - Parent container holding `aValue` (`undefined` at root).
 * @param bParent - Parent container holding `bValue` (`undefined` at root).
 * @param stack - Internal `WeakMap` tracking visited object pairs for circular references (initialized lazily for deep/cyclic graphs).
 */
export type EqualCustomizer = (
	objValue : any,
	othValue : any,
	key : PropertyKey,
	object : any,
	other : any,
	stack? : WeakMap<object, object>
) => boolean | undefined;

const hasOwn = Object.prototype.hasOwnProperty;
const propIsEnumerable = Object.prototype.propertyIsEnumerable;
const toString = Object.prototype.toString;

const CYCLE_DEPTH_THRESHOLD = 8;

export function areEqual(
	a : unknown,
	b : unknown,
	customizer? : EqualCustomizer
) : boolean {
	return compareValues( a, b, customizer, undefined, undefined, undefined, 0 );
}

export default areEqual;

function compareValues(
	a : any,
	b : any,
	customizer : EqualCustomizer | undefined,
	key : PropertyKey | undefined,
	parentA : any,
	parentB : any,
	depth : number,
	seen? : WeakMap<object, object>
) : boolean {
	if( customizer !== undefined ) {
		const custom = customizer( a, b, key, parentA, parentB, seen );
		if ( custom !== undefined ) { return Boolean( custom ) }
	}
	if ( a === b ) { return true }
	if ( a !== a && b !== b ) { return true }
	if ( a === null || b === null || typeof a !== 'object' || typeof b !== 'object' ) {
		return false
	}
	if( Array.isArray( a ) ) {
		if( !Array.isArray( b ) ) { return false }
		const len = a.length;
		if( b.length !== len ) { return false }
		if( len === 0 ) { return true }
		const nextSeen = trackCycle( a, b, depth, seen );
		if ( nextSeen === null ) { return true }
		for ( let i = 0; i < len; i++ ) {
			if( !compareValues( a[ i ], b[ i ], customizer, i, a, b, depth + 1, nextSeen ) ) {
				return false;
			}
		}
		return true;
	}
	if( Array.isArray( b ) ) { return false }
	const protoA = Object.getPrototypeOf( a );
	const protoB = Object.getPrototypeOf( b );
	if(( protoA === Object.prototype || protoA === null ) && (
		protoB === Object.prototype || protoB === null
	) ) {
		if( !isArgumentsObject( a ) && !isArgumentsObject( b ) ) {
			return comparePlainObjects( a, b, customizer, depth, seen );
		}
	}
	if( a.constructor !== b.constructor ) { return false }
	const tag = toString.call( a );
	if( tag !== toString.call( b ) ) { return false }
	switch( tag ) {
		case '[object Date]': {
			const ta = a.getTime();
			const tb = b.getTime();
			return ta === tb || ( ta !== ta && tb !== tb );
		};
		case '[object RegExp]': return a.source === b.source && a.flags === b.flags;
		case '[object Boolean]':
		case '[object Number]':
		case '[object String]':
		case '[object BigInt]':
		case '[object Symbol]': {
			const va = a.valueOf();
			const vb = b.valueOf();
			return va === vb || ( va !== va && vb !== vb );
		};
		case '[object Error]': return a.name === b.name && (
			a.message === b.message &&
			comparePlainObjects( a, b, customizer, depth, seen )
		);
		case '[object Arguments]': return comparePlainObjects(
			a, b, customizer, depth, seen
		);
		case '[object ArrayBuffer]':
		case '[object SharedArrayBuffer]': return compareByteBuffers(
			a, 0, a.byteLength, b, 0, b.byteLength
		);
		case '[object DataView]': return compareByteBuffers(
			a.buffer, a.byteOffset, a.byteLength, b.buffer, b.byteOffset, b.byteLength
		);
		case '[object Set]': {
			const size = a.size;
			if( size !== b.size ) { return false }
			if( size === 0 ) { return true }
			const nextSeen = trackCycle( a, b, depth, seen );
			if( nextSeen === null ) { return true }
			outer: for( const itemA of a ) {
				if( b.has( itemA ) ) { continue }
				if( itemA !== null && typeof itemA === 'object' ) {
					for( const itemB of b ) {
						if( compareValues( itemA, itemB, customizer, undefined, a, b, depth + 1, nextSeen ) ) {
							continue outer;
						}
					}
				}
				return false;
			}
			return true;
		}
		case '[object Map]': {
			const size = a.size;
			if( size !== b.size ) { return false }
			if( size === 0 ) { return true }
			const nextSeen = trackCycle( a, b, depth, seen );
			if ( nextSeen === null ) { return true }
			outer: for( const [ ka, va ] of a ) {
				if( b.has( ka ) ) {
					if ( !compareValues( va, b.get( ka ), customizer, ka, a, b, depth + 1, nextSeen ) ) {
						return false;
					}
					continue;
				}
				if( ka !== null && typeof ka === 'object' ) {
					for( const [ kb, vb ] of b ) {
						if(
							compareValues( ka, kb, customizer, undefined, a, b, depth + 1, nextSeen ) &&
							compareValues( va, vb, customizer, ka, a, b, depth + 1, nextSeen )
						) {
							continue outer;
						}
					}
				}
				return false;
			}
			return true;
		}
	}
	if( ArrayBuffer.isView( a ) ) {
		return compareByteBuffers(
			a.buffer, a.byteOffset, a.byteLength,
			b.buffer, b.byteOffset, b.byteLength
		);
	}
	return comparePlainObjects( a, b, customizer, depth, seen );
}

function comparePlainObjects(
	a : Record<PropertyKey, any>,
	b : Record<PropertyKey, any>,
	customizer : EqualCustomizer | undefined,
	depth : number,
	seen? : WeakMap<object, object>
) : boolean {
	const keysA = Object.keys( a );
	const keysB = Object.keys( b );
	const len = keysA.length;
	if( len !== keysB.length ) { return false }
	const symsA = Object.getOwnPropertySymbols( a );
	const symsB = Object.getOwnPropertySymbols( b );
	if( symsA.length !== symsB.length && (
		countEnumerableSymbols( a, symsA ) !== countEnumerableSymbols( b, symsB )
	) ) { return false }
	if( len === 0 && symsA.length === 0 ) { return true }
	const nextSeen = trackCycle( a, b, depth, seen );
	if( nextSeen === null ) { return true }
	for( let i = 0; i < len; i++ ) {
		const k = keysA[ i ];
		if( !hasOwn.call( b, k ) || !compareValues(
			a[ k ], b[ k ], customizer, k, a, b, depth + 1, nextSeen
		) ) { return false }
	}
	for( let i = 0, sLen = symsA.length; i < sLen; i++ ) {
		const sym = symsA[ i ];
		if( !propIsEnumerable.call( a, sym ) ) { continue }
		if( !propIsEnumerable.call( b, sym ) || !compareValues(
			a[ sym ], b[ sym ], customizer, sym, a, b, depth + 1, nextSeen
		) ) { return false }
	}
	return true;
}

function trackCycle(
	a : object,
	b : object,
	depth : number,
	seen? : WeakMap<object, object>
) : WeakMap<object, object> | null | undefined {
	if( seen !== undefined ) {
		if( seen.get( a ) === b ) { return null }
		seen.set( a, b );
		return seen;
	}
	if( depth < CYCLE_DEPTH_THRESHOLD ) {
		return undefined;
	}
	const map = new WeakMap<object, object>();
	map.set( a, b );
	return map;
}

function isArgumentsObject( v : unknown ) : boolean {
	return toString.call( v ) === '[object Arguments]';
}

function countEnumerableSymbols( obj : object, syms : Array<symbol> ) : number {
	let count = 0;
	for( let i = 0, len = syms.length; i < len; i++ ) {
		if( propIsEnumerable.call( obj, syms[ i ] ) ) { count++ }
	}
	return count;
}

function compareByteBuffers(
	bufA : ArrayBufferLike,
	offsetA : number,
	byteLength : number,
	bufB : ArrayBufferLike,
	offsetB : number,
	byteLengthB : number
) : boolean {
	if( byteLength !== byteLengthB ) { return false }
	if( bufA === bufB && offsetA === offsetB ) { return true }
	// Fast 32-bit word comparison when 4-byte aligned
	const wordCount = byteLength >>> 2;
	if( wordCount > 0 && ( offsetA & 3 ) === 0 && ( offsetB & 3 ) === 0 ) {
		const wa = new Uint32Array( bufA, offsetA, wordCount );
		const wb = new Uint32Array( bufB, offsetB, wordCount );
		for( let i = 0; i < wordCount; i++ ) {
			if( wa[ i ] !== wb[ i ] ) { return false }
		}
		const tailStart = wordCount << 2;
		if( tailStart === byteLength ) { return true }
		const ba = new Uint8Array( bufA, offsetA + tailStart, byteLength - tailStart );
		const bb = new Uint8Array( bufB, offsetB + tailStart, byteLength - tailStart );
		for( let i = 0; i < ba.length; i++ ) {
			if( ba[ i ] !== bb[ i ] ) { return false }
		}
		return true;
	}
	const va = new Uint8Array( bufA, offsetA, byteLength );
	const vb = new Uint8Array( bufB, offsetB, byteLength );
	for( let i = 0; i < byteLength; i++ ) {
		if( va[ i ] !== vb[ i ] ) { return false }
	}
	return true;
}

