# Deep Equality
<p align="center">
	<a href="https://typescriptlang.org">
		<img alt="TypeScript" src="https://badgen.net/badge/icon/typescript?icon=typescript&label">
	</a>
	<a href="https://github.com/webKrafters/deep-equality.js/actions">
		<img alt="GitHub Workflow Status" src="https://img.shields.io/github/actions/workflow/status/webKrafters/deep-equality.js/test.yml">
	</a>
	<a href="https://coveralls.io/github/webKrafters/deep-equality">
		<img alt="coverage" src="https://img.shields.io/coveralls/github/webKrafters/deep-equality.js">
	</a>
	<img alt="NPM" src="https://img.shields.io/npm/l/@webkrafters/deep-equality">
	<img alt="Maintenance" src="https://img.shields.io/maintenance/yes/2032">
	<img src="https://img.shields.io/badge/minzipped size-1.70%20kB-blue"
		alt="minzipped size"
		data-src="https://img.shields.io/badge/minzipped size-{wk-badge-encode-size}-blue"
	>
	<a href="https://www.npmjs.com/package/@webKrafters/deep-equality">
		<img alt="Downloads" src="https://img.shields.io/npm/dt/@webkrafters/deep-equality.svg">
	</a>
	<img alt="GitHub package.json version" src="https://img.shields.io/github/package-json/v/webKrafters/deep-equality.js?color=blue">
</p>

<ul>
	<li>
		Zero-dependency, high-speed deep equality comparator with full <b><code>lodash.isEqual</code></b> / <b><code>lodash.isEqualWith</code></b> parity.
	</li>
	<li>
		Deeply compares plain objects, null-prototype objects (<code>Object.create(null)</code>), arrays, enumerable <code>Symbol</code> keys, circular references, <code>Date</code>, <code>RegExp</code>, <code>Map</code> &amp; <code>Set</code> (including deep object keys/items), <code>ArrayBuffer</code>, <code>SharedArrayBuffer</code>, <code>DataView</code>, TypedArrays, boxed primitives, <code>Error</code> instances, and <code>Arguments</code>.
	</li>
	<li>
		Supports an optional <a href="#customizer"><b><code>EqualCustomizer</code></b></a> callback as the 3rd argument for custom comparison rules.
	</li>
</ul>

<p><b>Name:</b> @webkrafters/deep-equality</p>

<p>
	<b>Install:</b><br />
	<code>npm i -S @webkrafters/deep-equality</code><br />
	<code>npm i -D @webkrafters/deep-equality</code>
</p>

---

# Usage

```ts
import areEqual from '@webkrafters/deep-equality';
// Named import also available: import { areEqual } from '@webkrafters/deep-equality';

areEqual( compared, comprahend );
// => boolean

areEqual( compared, comparand, customizer );
// => boolean
```
---

## Parameters

<table>
	<thead>
		<th></th>
		<th>NAME</th>
		<th>DESCRIPTION</th>
		<th>TYPE</th>
		<th>DEFAULT</th>
	</thead>
	<tbody>
		<tr>
			<td>1.</td>
			<td><b>compared</b></td>
			<td>The first value to compare.</td>
			<td><code>unknown</code></td>
			<td>N.A.</td>
		</tr>
		<tr>
			<td>2.</td>
			<td><b>comparand</b></td>
			<td>The second value to compare.</td>
			<td><code>unknown</code></td>
			<td>N.A.</td>
		</tr>
		<tr>
			<td>3.</td>
			<td>
				<b>customizer</b><br />
				<i>[optional]</i>
			</td>
			<td>
				Optional callback <code>(objValue, othValue, key, object, other, stack) =&gt; boolean | undefined</code> returning a boolean result or <code>undefined</code> to fall back to default deep comparison.
			</td>
			<td><code>EqualCustomizer</code></td>
			<td><code>undefined</code></td>
		</tr>
	</tbody>
</table>

---

# Examples

## 1. Standard Deep Comparison

```ts
import areEqual from '@webkrafters/deep-equality';

const sym = Symbol( 'meta' );

const compared = {
    user: {
        id: 1,
        roles: new Set([ 'admin', {
            scope: 'billing'
        }])
    },
    createdAt: new Date( '2026-01-01T00:00:00.000Z' ),
    bytes: new Uint8Array([ 1, 2, 3, 4 ]),
    [ sym ]: {
        active: true
    }
};

const comparand = {
    user: {
        id: 1,
        roles: new Set([{
            scope: 'billing'
        }, 'admin' ])
    },
    createdAt: new Date( '2026-01-01T00:00:00.000Z' ),
    bytes: new Uint8Array([ 1, 2, 3, 4 ]),
    [ sym ]: {
        active: true
    }
};

areEqual( compared, comparand );
// => true
```

<h2 id="customizer">
	2. Custom Comparison Rule (<a href="#customeq"><code>EqualCustomizer</code></a>)
</h2>

```ts
import areEqual, {
    type EqualCustomizer
} from '@webkrafters/deep-equality';

const ignoreTimestamps : EqualCustomizer = ( a, b, key ) => 
    key === 'updatedAt' ? true : undefined;

areEqual(
    { name: 'Ada', updatedAt: 1000 },
    { name: 'Ada', updatedAt: 2000 },
    ignoreTimestamps
); // => true

```

<h1 id="customeq"><code>EqualCustomizer</code></h1>

### Callback Signature

```ts
type EqualCustomizer = (
    aValue: any,
    bValue: any,
    key: PropertyKey,
    aParent: any,
    bParent: any,
    stack: WeakMap<object, object>
) => boolean | undefined;
```

### Parameters

<table>
	<thead>
		<th></th>
		<th>NAME</th>
		<th>DESCRIPTION</th>
		<th>TYPE</th>
	</thead>
	<tbody>
		<tr>
			<td>1.</td>
			<td><b>aValue</b></td>
			<td>Current value from the first <code>(compared)</code> argument being compared.</td>
			<td><code>any</code></td>
		</tr>
		<tr>
			<td>2.</td>
			<td><b>bValue</b></td>
			<td>Current value from the second <code>(comparand)</code> argument being compared.</td>
			<td><code>any</code></td>
		</tr>
		<tr>
			<td>3.</td>
			<td><b>key</b></td>
			<td>Property key, array index, symbol, or Map key corresponding to aValue and bValue within their parent objects (<code>undefined</code> at the root level or for Set entries).</td>
			<td><code>PropertyKey</code></td>
		</tr>
		<tr>
			<td>4.</td>
			<td><b>aParent</b></td>
			<td>Parent object, array, Map, or Set containing aValue (<code>undefined</code> at the root level).</td>
			<td><code>any</code></td>
		</tr>
		<tr>
			<td>5.</td>
			<td><b>bParent</b></td>
			<td>Parent object, array, Map, or Set containing bValue (<code>undefined</code> at the root level).</td>
			<td><code>any</code></td>
		</tr>
		<tr>
			<td>6.</td>
			<td>
				<b>stack</b><br />
				<i>[optional]</i>
			</td>
			<td>Internal WeakMap tracking visited object pairs to prevent infinite recursion on circular references (undefined for shallow acyclic trees).</td>
			<td><code>WeakMap<object, object></code></td>
		</tr>
	</tbody>
</table>
	
### Return Value:
<b><code>boolean</code></b> preempts & overrides equality for the current pair.<br />
<b><code>undefined</code></b> to delegate to <code>areEqual</code>'s built-in comparison.

---

# License

MIT
