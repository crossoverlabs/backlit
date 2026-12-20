/**
 * The custom rules of Backlit. `docs/lint-rules.md` at the root of the
 * repository describes each rule and the files it applies to. `packages.js`
 * turns them on for each package.
 */

import catchRethrows from './rules/catch_rethrows.js'
import designSystemSlot from './rules/design_system_slot.js'
import disableReason from './rules/disable_reason.js'
import noCallbackInRender from './rules/no_callback_in_render.js'
import noDomQueries from './rules/no_dom_queries.js'
import noHelperFunctions from './rules/no_helper_functions.js'
import noMarkup from './rules/no_markup.js'
import noTopLevelFunctions from './rules/no_top_level_functions.js'
import noUtilityModules from './rules/no_utility_modules.js'
import oneExportedComponent from './rules/one_exported_component.js'
import protocolJsonOnly from './rules/protocol_json_only.js'
import protocolTypesOnly from './rules/protocol_types_only.js'
import testFileTopLevel from './rules/test_file_top_level.js'
import throwTypedErrors from './rules/throw_typed_errors.js'
import typesInTypesFolder from './rules/types_in_types_folder.js'

export default {
  meta: { name: 'backlit' },
  rules: {
    'catch-rethrows': catchRethrows,
    'design-system-slot': designSystemSlot,
    'disable-reason': disableReason,
    'no-callback-in-render': noCallbackInRender,
    'no-dom-queries': noDomQueries,
    'no-helper-functions': noHelperFunctions,
    'no-markup': noMarkup,
    'no-top-level-functions': noTopLevelFunctions,
    'no-utility-modules': noUtilityModules,
    'one-exported-component': oneExportedComponent,
    'protocol-json-only': protocolJsonOnly,
    'protocol-types-only': protocolTypesOnly,
    'test-file-top-level': testFileTopLevel,
    'throw-typed-errors': throwTypedErrors,
    'types-in-types-folder': typesInTypesFolder,
  },
}
