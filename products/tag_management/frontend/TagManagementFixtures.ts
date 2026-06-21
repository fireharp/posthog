export type TagManagementTab = 'tags' | 'versions' | 'triggers' | 'diagnostics' | 'imports'

export type TagManagementScenario =
    | 'empty'
    | 'tags-healthy'
    | 'tags-with-issues'
    | 'add-tag-provider-picker'
    | 'add-tag-meta-hybrid-configured'
    | 'add-tag-consent-blocked'
    | 'versions-publishing'
    | 'add-trigger-basic'
    | 'add-trigger-advanced-conditions'
    | 'diagnostics-all-clear'
    | 'diagnostics-pixel-did-not-fire'
    | 'diagnostics-consent-denied'
    | 'diagnostics-provider-rejected'
    | 'diagnostics-payload-incomplete'
    | 'diagnostics-deduplication-missing'
    | 'import-gtm-ready-to-apply'
    | 'import-gtm-mixed-support'
    | 'import-gtm-invalid-file'
    | 'loading'
    | 'mobile-narrow'

export type TagHealth = 'healthy' | 'warning' | 'error' | 'draft' | 'disabled'
export type DeliveryMode = 'Browser' | 'Server' | 'Hybrid'
export type ConsentStatus = 'Granted' | 'Denied' | 'Missing' | 'Partial' | 'Not required'
export type DiagnosticSeverity = 'success' | 'warning' | 'error'
export type CodeFixStatus = 'ready' | 'needs-review' | 'blocked' | 'queued'
export type PublishEnvironment = 'Live' | 'Preview'

export interface CodeFixRecommendation {
    status: CodeFixStatus
    confidence: 'High' | 'Medium' | 'Needs context'
    repository: string
    surfaces: string[]
    prompt: string
    acceptance: string[]
    blockedReason?: string
}

export interface TagProvider {
    id: string
    name: string
    category: 'Ads' | 'Analytics' | 'Tag loader'
    delivery: DeliveryMode[]
    status: 'Ready' | 'Needs template' | 'Coming soon'
    description: string
    recommended?: boolean
}

export interface TagRow {
    id: string
    name: string
    provider: string
    delivery: DeliveryMode
    triggers: string[]
    consent: ConsentStatus
    health: TagHealth
    lastFired: string
    fired7d: string
    matchRate: string
    issue?: string
}

export interface TriggerRow {
    id: string
    name: string
    source: 'Event' | 'Page' | 'Person'
    conditions: string[]
    tagsUsing: number
    lastMatched: string
    status: 'Live' | 'Draft' | 'Paused'
}

export interface TagVersionRow {
    id: string
    versionNumber: number
    name: string
    description: string
    createdAt: string
    createdBy: string
    tags: number
    triggers: number
    environments: PublishEnvironment[]
}

export interface TagPublicationState {
    workspaceStatus: 'Published' | 'Unpublished changes'
    liveVersion: number
    previewVersion?: number
    unpublishedChanges: string[]
    lastPublishedAt: string
}

export interface DiagnosticIssue {
    id: string
    severity: DiagnosticSeverity
    title: string
    tagName: string
    eventName: string
    summary: string
    evidence: string[]
    remediation: string
    browserStatus: 'Fired' | 'Did not fire' | 'Not configured' | 'Skipped'
    serverStatus: 'Sent' | 'Rejected' | 'Skipped' | 'Not configured'
    codeFix: CodeFixRecommendation
}

export interface ImportPreview {
    status: 'ready' | 'mixed' | 'invalid'
    filename: string
    supportedTags: number
    triggers: number
    variables: number
    warnings: string[]
    unsupported: string[]
    error?: string
}

export interface TagManagementScenarioConfig {
    defaultTab: TagManagementTab
    tags: TagRow[]
    versions: TagVersionRow[]
    publicationState: TagPublicationState
    triggers: TriggerRow[]
    diagnostics: DiagnosticIssue[]
    addTagStep?: 'provider' | 'configured' | 'consent-blocked'
    triggerBuilder?: 'basic' | 'advanced'
    importPreview?: ImportPreview
    loading?: boolean
    empty?: boolean
    compact?: boolean
    banner?: {
        type: 'info' | 'warning' | 'error' | 'success'
        title: string
        description: string
    }
}

export const providers: TagProvider[] = [
    {
        id: 'meta',
        name: 'Meta Ads',
        category: 'Ads',
        delivery: ['Hybrid', 'Browser', 'Server'],
        status: 'Needs template',
        recommended: true,
        description: 'Pixel plus Conversions API with event ID deduplication and match quality checks.',
    },
    {
        id: 'tiktok',
        name: 'TikTok Ads',
        category: 'Ads',
        delivery: ['Hybrid', 'Server'],
        status: 'Ready',
        recommended: true,
        description: 'Events API with pixel ID alignment for browser and server conversion matching.',
    },
    {
        id: 'google-ads',
        name: 'Google Ads',
        category: 'Ads',
        delivery: ['Server'],
        status: 'Ready',
        recommended: true,
        description: 'Enhanced conversions and offline conversion uploads from PostHog events.',
    },
    {
        id: 'google-tag-manager',
        name: 'Google Tag Manager',
        category: 'Tag loader',
        delivery: ['Browser'],
        status: 'Ready',
        description: 'Load an existing GTM web container while PostHog evaluates triggers and diagnostics.',
    },
    {
        id: 'linkedin',
        name: 'LinkedIn Ads',
        category: 'Ads',
        delivery: ['Server'],
        status: 'Ready',
        description: 'Conversions API events using first-party identifiers and campaign metadata.',
    },
    {
        id: 'microsoft',
        name: 'Microsoft Ads',
        category: 'Ads',
        delivery: ['Server'],
        status: 'Ready',
        description: 'UET conversion uploads with click ID and order ID matching.',
    },
    {
        id: 'applovin',
        name: 'AppLovin',
        category: 'Ads',
        delivery: ['Server'],
        status: 'Coming soon',
        description: 'Post-install and purchase callbacks for mobile attribution workflows.',
    },
]

export const healthyTags: TagRow[] = [
    {
        id: 'tag-meta-purchase',
        name: 'Meta purchase conversion',
        provider: 'Meta Ads',
        delivery: 'Hybrid',
        triggers: ['Purchase completed'],
        consent: 'Granted',
        health: 'healthy',
        lastFired: '3 min ago',
        fired7d: '12.4k',
        matchRate: '91%',
    },
    {
        id: 'tag-google-lead',
        name: 'Google Ads qualified lead',
        provider: 'Google Ads',
        delivery: 'Server',
        triggers: ['Qualified lead'],
        consent: 'Granted',
        health: 'healthy',
        lastFired: '8 min ago',
        fired7d: '2.1k',
        matchRate: '84%',
    },
    {
        id: 'tag-tiktok-view-content',
        name: 'TikTok view content',
        provider: 'TikTok Ads',
        delivery: 'Hybrid',
        triggers: ['Product page view'],
        consent: 'Granted',
        health: 'healthy',
        lastFired: '11 min ago',
        fired7d: '38.8k',
        matchRate: '79%',
    },
    {
        id: 'tag-linkedin-lead',
        name: 'LinkedIn demo request',
        provider: 'LinkedIn Ads',
        delivery: 'Server',
        triggers: ['Demo requested'],
        consent: 'Granted',
        health: 'healthy',
        lastFired: '41 min ago',
        fired7d: '412',
        matchRate: '88%',
    },
]

export const issueTags: TagRow[] = [
    ...healthyTags.slice(0, 2),
    {
        id: 'tag-meta-browser',
        name: 'Meta browser purchase pixel',
        provider: 'Meta Ads',
        delivery: 'Browser',
        triggers: ['Purchase completed'],
        consent: 'Granted',
        health: 'error',
        lastFired: 'Never',
        fired7d: '0',
        matchRate: '0%',
        issue: 'Pixel did not fire on the checkout confirmation page.',
    },
    {
        id: 'tag-tiktok-complete-payment',
        name: 'TikTok complete payment',
        provider: 'TikTok Ads',
        delivery: 'Server',
        triggers: ['Purchase completed'],
        consent: 'Denied',
        health: 'warning',
        lastFired: '2 days ago',
        fired7d: '183',
        matchRate: '52%',
        issue: 'Ads consent denied for 37% of matching events.',
    },
    {
        id: 'tag-snapchat-signup',
        name: 'Snapchat sign-up',
        provider: 'Snapchat Ads',
        delivery: 'Server',
        triggers: ['Account created'],
        consent: 'Partial',
        health: 'warning',
        lastFired: '19 min ago',
        fired7d: '729',
        matchRate: '46%',
        issue: 'Payload is missing email or phone hashes on most events.',
    },
]

export const triggers: TriggerRow[] = [
    {
        id: 'trigger-purchase',
        name: 'Purchase completed',
        source: 'Event',
        conditions: ['event = purchase', 'properties.value > 0', 'properties.currency is set'],
        tagsUsing: 4,
        lastMatched: '3 min ago',
        status: 'Live',
    },
    {
        id: 'trigger-qualified-lead',
        name: 'Qualified lead',
        source: 'Event',
        conditions: ['event = demo requested', 'person.email is set', 'company_size >= 50'],
        tagsUsing: 2,
        lastMatched: '8 min ago',
        status: 'Live',
    },
    {
        id: 'trigger-product-page',
        name: 'Product page view',
        source: 'Page',
        conditions: ['pathname starts with /products/', 'utm_source is set'],
        tagsUsing: 3,
        lastMatched: '1 min ago',
        status: 'Live',
    },
    {
        id: 'trigger-retention-risk',
        name: 'Retention risk audience',
        source: 'Person',
        conditions: ['plan = paid', 'last_seen > 14 days ago', 'health_score < 40'],
        tagsUsing: 1,
        lastMatched: '2 hours ago',
        status: 'Draft',
    },
]

export const versions: TagVersionRow[] = [
    {
        id: 'tag-version-4',
        versionNumber: 4,
        name: 'Checkout consent fixes',
        description: 'Updated consent gates for Meta and TikTok purchase events.',
        createdAt: 'Today, 10:42',
        createdBy: 'Alex Kim',
        tags: 4,
        triggers: 3,
        environments: ['Live'],
    },
    {
        id: 'tag-version-5',
        versionNumber: 5,
        name: 'Google Ads lead preview',
        description: 'Adds preflight validation for qualified lead conversion actions.',
        createdAt: 'Today, 11:18',
        createdBy: 'Alex Kim',
        tags: 5,
        triggers: 4,
        environments: ['Preview'],
    },
    {
        id: 'tag-version-3',
        versionNumber: 3,
        name: 'Baseline import cleanup',
        description: 'Converted supported GTM tags and disabled unsupported custom HTML.',
        createdAt: 'Yesterday, 16:09',
        createdBy: 'Priya Shah',
        tags: 4,
        triggers: 3,
        environments: [],
    },
]

export const publicationState: TagPublicationState = {
    workspaceStatus: 'Unpublished changes',
    liveVersion: 4,
    previewVersion: 5,
    unpublishedChanges: [
        'Meta purchase conversion URL template changed.',
        'Retention risk audience trigger is still draft.',
        'Diagnostics sample rate changed from 25% to 50%.',
    ],
    lastPublishedAt: 'Today, 10:45',
}

export const diagnostics: DiagnosticIssue[] = [
    {
        id: 'pixel-did-not-fire',
        severity: 'error',
        title: 'Browser pixel did not fire',
        tagName: 'Meta browser purchase pixel',
        eventName: 'purchase',
        summary: 'The purchase event matched the trigger, but no browser pixel request was observed.',
        evidence: [
            'Trigger matched event uuid 018f4d8f-7f44-7d2e-9ad7',
            'Page URL matched /checkout/complete',
            'No request to connect.facebook.net or graph.facebook.com detected within 5 seconds',
        ],
        remediation:
            'Check that the PostHog web script loads before checkout completion and that the tag is enabled for this domain.',
        browserStatus: 'Did not fire',
        serverStatus: 'Sent',
        codeFix: {
            status: 'ready',
            confidence: 'Medium',
            repository: 'PostHog/posthog-js',
            surfaces: [
                'packages/web/src/posthog-web.ts',
                'packages/core/src/posthog-core.ts',
                'Checkout instrumentation',
            ],
            prompt: 'Investigate why the Meta browser purchase pixel did not fire for the purchase trigger on /checkout/complete. Use the diagnostic evidence, verify the posthog-js checkout capture path, and propose a patch so the browser pixel emits only when ads consent is granted.',
            acceptance: [
                'Browser pixel fires for a matching checkout completion event.',
                'No browser request is sent when ads consent is denied.',
                'The diagnostic test action reports browser = Fired.',
            ],
        },
    },
    {
        id: 'consent-denied',
        severity: 'warning',
        title: 'Ads consent denied',
        tagName: 'TikTok complete payment',
        eventName: 'purchase',
        summary: 'The tag was skipped because the consent snapshot did not include ads permission.',
        evidence: [
            'Required consent: ads_storage = granted',
            'Observed consent: ads_storage = denied, analytics_storage = granted',
            'Ketch purpose advertising returned false',
        ],
        remediation:
            'Review the consent mapping for advertising purposes or keep the tag fail-closed for denied users.',
        browserStatus: 'Skipped',
        serverStatus: 'Skipped',
        codeFix: {
            status: 'blocked',
            confidence: 'Needs context',
            repository: 'PostHog/posthog',
            surfaces: ['Consent purpose mapping', 'Tag consent gates', 'Ketch integration settings'],
            prompt: 'Review the TikTok complete payment tag consent mapping. The diagnostic saw Ketch advertising = false while ads_storage was required. Confirm whether this should remain fail-closed or map a different CMP purpose before changing code.',
            acceptance: [
                'The tag remains skipped for denied advertising consent.',
                'The settings UI shows the exact CMP purpose used for ads consent.',
                'Diagnostics explain the consent source and required purpose.',
            ],
            blockedReason:
                'Needs a human decision on whether denied Ketch advertising consent should stay fail-closed.',
        },
    },
    {
        id: 'provider-rejected',
        severity: 'error',
        title: 'Provider rejected the event',
        tagName: 'Google Ads qualified lead',
        eventName: 'demo requested',
        summary:
            'Google Ads rejected the conversion upload because the conversion action ID was not valid for this account.',
        evidence: [
            'HTTP 400 from Google Ads API',
            'conversion_action_id: 981122441',
            'gclid present, order_id present, value present',
        ],
        remediation: 'Confirm the conversion action ID and customer account selected for this tag.',
        browserStatus: 'Not configured',
        serverStatus: 'Rejected',
        codeFix: {
            status: 'needs-review',
            confidence: 'Medium',
            repository: 'PostHog/posthog',
            surfaces: [
                'Google Ads destination template',
                'Provider credential settings',
                'Conversion action validation',
            ],
            prompt: 'Add a preflight validation for the Google Ads qualified lead tag so invalid conversion action IDs are caught before publish. Use the provider rejection evidence and surface the account/action mismatch in diagnostics.',
            acceptance: [
                'Invalid conversion action IDs block publish with a clear error.',
                'Provider rejection diagnostics link back to the credential settings.',
                'A valid Google Ads tag can still send server conversions.',
            ],
        },
    },
    {
        id: 'payload-incomplete',
        severity: 'warning',
        title: 'Payload is missing match fields',
        tagName: 'Snapchat sign-up',
        eventName: 'account created',
        summary: 'The server event was sent, but match quality is low because user identifiers are incomplete.',
        evidence: [
            'Email hash missing on 72% of events',
            'Phone hash missing on 98% of events',
            'Click ID present on 31% of events',
        ],
        remediation:
            'Map email and phone fields from person properties, and verify masking rules do not remove them before hashing.',
        browserStatus: 'Not configured',
        serverStatus: 'Sent',
        codeFix: {
            status: 'ready',
            confidence: 'High',
            repository: 'PostHog/posthog',
            surfaces: ['Snapchat destination template', 'Person property mapping', 'Masking and hashing rules'],
            prompt: 'Improve the Snapchat sign-up server conversion mapping so email and phone hashes are populated from person properties before the payload is sent. Preserve masking rules, hash identifiers server-side, and update diagnostics to show match-field coverage.',
            acceptance: [
                'Email and phone hashes are present when person properties exist.',
                'Masked values are never sent raw to Snapchat.',
                'Match-field coverage improves in the diagnostic summary.',
            ],
        },
    },
    {
        id: 'deduplication-missing',
        severity: 'warning',
        title: 'Browser and server events cannot deduplicate',
        tagName: 'Meta purchase conversion',
        eventName: 'purchase',
        summary: 'Both delivery paths fired, but they used different event IDs.',
        evidence: [
            'Browser event_id: ph_018f4d8f_browser',
            'Server event_id: 018f4d8f-7f44-7d2e-9ad7',
            'Provider will count these as separate conversions',
        ],
        remediation: 'Use the same PostHog event UUID for browser pixel and CAPI event_id.',
        browserStatus: 'Fired',
        serverStatus: 'Sent',
        codeFix: {
            status: 'queued',
            confidence: 'High',
            repository: 'PostHog/posthog + PostHog/posthog-js',
            surfaces: ['Meta browser pixel template', 'Meta CAPI destination template', 'Event UUID propagation'],
            prompt: 'Fix Meta hybrid deduplication by using the same PostHog event UUID for browser pixel event_id and server CAPI event_id. Update both delivery paths and add a regression check for matching purchase conversions.',
            acceptance: [
                'Browser and server delivery use the same event_id for one PostHog event.',
                'The provider receives one deduplicated conversion.',
                'Diagnostics no longer warn on Meta purchase deduplication.',
            ],
        },
    },
]

export const importPreviews: Record<'ready' | 'mixed' | 'invalid', ImportPreview> = {
    ready: {
        status: 'ready',
        filename: 'GTM-WEB-production.json',
        supportedTags: 12,
        triggers: 9,
        variables: 18,
        warnings: [],
        unsupported: [],
    },
    mixed: {
        status: 'mixed',
        filename: 'GTM-WEB-growth-container.json',
        supportedTags: 8,
        triggers: 11,
        variables: 27,
        warnings: [
            'Meta custom HTML tag can be converted to a native Meta Ads tag after review.',
            'Two triggers use regex matching and need manual confirmation.',
            'Consent initialization tag maps to ads and analytics purposes.',
        ],
        unsupported: [
            'Custom HTML: Hotjar recorder',
            'Custom template: vendorSpecificQueue',
            'JavaScript variable: normalizeCart',
        ],
    },
    invalid: {
        status: 'invalid',
        filename: 'gtm-export-latest.json',
        supportedTags: 0,
        triggers: 0,
        variables: 0,
        warnings: [],
        unsupported: [],
        error: 'This file is not a valid GTM container export. Expected containerVersion.tag and containerVersion.trigger arrays.',
    },
}

const baseScenario = {
    tags: healthyTags,
    versions,
    publicationState,
    triggers,
    diagnostics: [],
}

export const scenarios: Record<TagManagementScenario, TagManagementScenarioConfig> = {
    empty: {
        ...baseScenario,
        defaultTab: 'tags',
        tags: [],
        empty: true,
    },
    'tags-healthy': {
        ...baseScenario,
        defaultTab: 'tags',
        banner: {
            type: 'success',
            title: 'All active tags are firing as expected',
            description: 'No delivery, consent, or provider issues were detected in the last 24 hours.',
        },
    },
    'tags-with-issues': {
        ...baseScenario,
        defaultTab: 'tags',
        tags: issueTags,
        diagnostics,
        banner: {
            type: 'warning',
            title: 'Three tags need attention',
            description: 'PostHog detected firing, consent, and payload quality issues across ads destinations.',
        },
    },
    'add-tag-provider-picker': {
        ...baseScenario,
        defaultTab: 'tags',
        addTagStep: 'provider',
    },
    'add-tag-meta-hybrid-configured': {
        ...baseScenario,
        defaultTab: 'tags',
        addTagStep: 'configured',
    },
    'add-tag-consent-blocked': {
        ...baseScenario,
        defaultTab: 'tags',
        addTagStep: 'consent-blocked',
        diagnostics: [diagnostics[1]],
    },
    'versions-publishing': {
        ...baseScenario,
        defaultTab: 'versions',
    },
    'add-trigger-basic': {
        ...baseScenario,
        defaultTab: 'triggers',
        triggerBuilder: 'basic',
    },
    'add-trigger-advanced-conditions': {
        ...baseScenario,
        defaultTab: 'triggers',
        triggerBuilder: 'advanced',
    },
    'diagnostics-all-clear': {
        ...baseScenario,
        defaultTab: 'diagnostics',
        banner: {
            type: 'success',
            title: 'Diagnostics are clear',
            description: 'Recent test events fired with full payloads and matching consent snapshots.',
        },
    },
    'diagnostics-pixel-did-not-fire': {
        ...baseScenario,
        defaultTab: 'diagnostics',
        tags: issueTags,
        diagnostics: [diagnostics[0]],
    },
    'diagnostics-consent-denied': {
        ...baseScenario,
        defaultTab: 'diagnostics',
        tags: issueTags,
        diagnostics: [diagnostics[1]],
    },
    'diagnostics-provider-rejected': {
        ...baseScenario,
        defaultTab: 'diagnostics',
        tags: issueTags,
        diagnostics: [diagnostics[2]],
    },
    'diagnostics-payload-incomplete': {
        ...baseScenario,
        defaultTab: 'diagnostics',
        tags: issueTags,
        diagnostics: [diagnostics[3]],
    },
    'diagnostics-deduplication-missing': {
        ...baseScenario,
        defaultTab: 'diagnostics',
        tags: issueTags,
        diagnostics: [diagnostics[4]],
    },
    'import-gtm-ready-to-apply': {
        ...baseScenario,
        defaultTab: 'imports',
        importPreview: importPreviews.ready,
    },
    'import-gtm-mixed-support': {
        ...baseScenario,
        defaultTab: 'imports',
        importPreview: importPreviews.mixed,
    },
    'import-gtm-invalid-file': {
        ...baseScenario,
        defaultTab: 'imports',
        importPreview: importPreviews.invalid,
    },
    loading: {
        ...baseScenario,
        defaultTab: 'tags',
        loading: true,
    },
    'mobile-narrow': {
        ...baseScenario,
        defaultTab: 'diagnostics',
        tags: issueTags,
        diagnostics: [diagnostics[0], diagnostics[1]],
        compact: true,
    },
}
