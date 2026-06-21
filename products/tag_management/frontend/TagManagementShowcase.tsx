import { useEffect, useMemo, useState } from 'react'

import {
    IconCheck,
    IconCode,
    IconCopy,
    IconDatabase,
    IconExternal,
    IconFilter,
    IconGear,
    IconGlobe,
    IconInfo,
    IconListTree,
    IconLock,
    IconLogomark,
    IconPlay,
    IconPlus,
    IconRefresh,
    IconServer,
    IconShield,
    IconSparkles,
    IconTarget,
    IconUpload,
    IconWarning,
    IconX,
} from '@posthog/icons'
import { LemonBanner, LemonButton, LemonInput, LemonSelect, LemonTabs, LemonTag } from '@posthog/lemon-ui'

import { LemonTable } from 'lib/lemon-ui/LemonTable'

import { SceneContent } from '~/layout/scenes/components/SceneContent'
import { SceneTitleSection } from '~/layout/scenes/components/SceneTitleSection'

import {
    CodeFixRecommendation,
    ConsentStatus,
    DeliveryMode,
    DiagnosticIssue,
    ImportPreview,
    TagPublicationState,
    TagHealth,
    TagManagementScenario,
    TagManagementTab,
    TagProvider,
    TagRow,
    TagVersionRow,
    TriggerRow,
    providers,
    scenarios,
} from './TagManagementFixtures'

interface TagManagementShowcaseProps {
    scenario?: TagManagementScenario
    initialTab?: TagManagementTab
}

export function TagManagementShowcase({
    scenario = 'tags-healthy',
    initialTab,
}: TagManagementShowcaseProps): JSX.Element {
    const config = scenarios[scenario]
    const [activeTab, setActiveTab] = useState<TagManagementTab>(initialTab ?? config.defaultTab)

    useEffect(() => {
        setActiveTab(initialTab ?? config.defaultTab)
    }, [config.defaultTab, initialTab, scenario])

    const tabs = useMemo(
        () => [
            {
                key: 'tags' as const,
                label: <TabLabel label="Tags" count={config.tags.length} />,
                content: <TagsTab scenario={scenario} />,
            },
            {
                key: 'versions' as const,
                label: <TabLabel label="Versions" count={config.versions.length} />,
                content: <VersionsTab scenario={scenario} />,
            },
            {
                key: 'triggers' as const,
                label: <TabLabel label="Triggers" count={config.triggers.length} />,
                content: <TriggersTab scenario={scenario} />,
            },
            {
                key: 'diagnostics' as const,
                label: <TabLabel label="Diagnostics" count={config.diagnostics.length} tone="warning" />,
                content: <DiagnosticsTab scenario={scenario} />,
            },
            {
                key: 'imports' as const,
                label: 'Imports',
                content: <ImportsTab scenario={scenario} />,
            },
        ],
        [config.diagnostics.length, config.tags.length, config.triggers.length, config.versions.length, scenario]
    )

    return (
        <div className="min-h-screen bg-primary">
            <SceneContent className={config.compact ? 'max-w-[390px] mx-auto px-3 py-3' : 'px-4 py-4'}>
                <SceneTitleSection
                    name="Tag management"
                    description="Manage browser pixels, server conversions, consent gates, GTM imports, and firing diagnostics from one PostHog-native surface."
                    resourceType={{ type: 'data_pipeline' }}
                    noPadding={config.compact}
                    actions={
                        <div className="flex gap-1.5 flex-wrap justify-end">
                            <LemonButton
                                type="secondary"
                                size="small"
                                icon={<IconPlus />}
                                disabledReason={config.loading ? 'Tags are still loading' : undefined}
                            >
                                Add tag
                            </LemonButton>
                            <LemonButton type="secondary" size="small" icon={<IconFilter />}>
                                Add trigger
                            </LemonButton>
                            <LemonButton type="primary" size="small" icon={<IconUpload />} loading={config.loading}>
                                Import from GTM
                            </LemonButton>
                        </div>
                    }
                />

                <LemonTabs
                    activeKey={activeTab}
                    onChange={setActiveTab}
                    tabs={tabs}
                    sceneInset={!config.compact}
                    data-attr="tag-management-tabs"
                    rightSlot={
                        <div className="hidden md:flex items-center gap-2 text-xs text-secondary">
                            <IconUpload className="text-base" />
                            <span>Live v{config.publicationState.liveVersion}</span>
                            <LemonTag
                                size="small"
                                type={
                                    config.publicationState.workspaceStatus === 'Unpublished changes'
                                        ? 'warning'
                                        : 'success'
                                }
                            >
                                {config.publicationState.workspaceStatus}
                            </LemonTag>
                        </div>
                    }
                />
            </SceneContent>
        </div>
    )
}

function TabLabel({
    label,
    count,
    tone = 'muted',
}: {
    label: string
    count: number
    tone?: 'muted' | 'warning'
}): JSX.Element {
    return (
        <span className="inline-flex items-center gap-1.5">
            <span>{label}</span>
            {count > 0 && (
                <LemonTag size="small" type={tone === 'warning' && count > 0 ? 'warning' : 'muted'}>
                    {count}
                </LemonTag>
            )}
        </span>
    )
}

function TagsTab({ scenario }: { scenario: TagManagementScenario }): JSX.Element {
    const config = scenarios[scenario]

    if (config.loading) {
        return (
            <div className="space-y-4" data-attr="tag-management-loading">
                <LemonBanner type="info">Loading tags, recent firing status, and provider diagnostics.</LemonBanner>
                <LemonTable<TagRow>
                    loading
                    loadingSkeletonRows={6}
                    rowKey="id"
                    dataSource={[]}
                    columns={tagColumns}
                    nouns={['tag', 'tags']}
                />
            </div>
        )
    }

    if (config.addTagStep === 'provider') {
        return <ProviderPicker />
    }

    if (config.addTagStep === 'configured' || config.addTagStep === 'consent-blocked') {
        return <AddTagConfiguration blocked={config.addTagStep === 'consent-blocked'} />
    }

    if (config.empty) {
        return <EmptyTagsState />
    }

    return (
        <div className="space-y-4" data-attr="tag-management-tags">
            {config.banner && (
                <LemonBanner type={config.banner.type}>
                    <BannerText title={config.banner.title} description={config.banner.description} />
                </LemonBanner>
            )}
            <MetricsSummary tags={config.tags} diagnostics={config.diagnostics} />
            <div className="bg-surface-primary border rounded">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-3 border-b">
                    <div>
                        <h3 className="font-semibold mb-0">Configured tags</h3>
                        <p className="text-sm text-secondary mb-0">
                            Browser pixels and server-side conversion calls managed by PostHog.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <LemonInput
                            type="search"
                            size="small"
                            placeholder="Search tags"
                            value=""
                            onChange={() => null}
                            className="w-full md:w-56"
                        />
                        <LemonSelect
                            size="small"
                            value="all"
                            onChange={() => null}
                            options={[
                                { value: 'all', label: 'All providers' },
                                { value: 'ads', label: 'Ads' },
                                { value: 'server', label: 'Server-side' },
                                { value: 'issues', label: 'Needs attention' },
                            ]}
                        />
                    </div>
                </div>
                <LemonTable<TagRow>
                    rowKey="id"
                    dataSource={config.tags}
                    columns={tagColumns}
                    nouns={['tag', 'tags']}
                    embedded
                />
            </div>
        </div>
    )
}

function VersionsTab({ scenario }: { scenario: TagManagementScenario }): JSX.Element {
    const config = scenarios[scenario]
    const publication = config.publicationState

    return (
        <div className="space-y-4" data-attr="tag-management-versions">
            <LemonBanner type={publication.workspaceStatus === 'Unpublished changes' ? 'warning' : 'success'}>
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 w-full">
                    <BannerText
                        title={
                            publication.workspaceStatus === 'Unpublished changes'
                                ? 'Workspace has unpublished changes'
                                : 'Workspace matches live'
                        }
                        description="Create an immutable version, publish it to an environment, or republish an older version to roll back."
                    />
                    <div className="flex gap-2">
                        <LemonButton type="secondary" size="small" icon={<IconPlay />}>
                            Preview draft
                        </LemonButton>
                        <LemonButton type="primary" size="small" icon={<IconUpload />}>
                            Create version
                        </LemonButton>
                    </div>
                </div>
            </LemonBanner>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <PublicationCard
                    title="Live"
                    versionNumber={publication.liveVersion}
                    description="Served to normal SDK remote config."
                />
                <PublicationCard
                    title="Preview"
                    versionNumber={publication.previewVersion}
                    description="Served only to preview/debug sessions."
                />
                <WorkspaceChanges publication={publication} />
            </div>
            <div className="bg-surface-primary border rounded">
                <div className="p-3 border-b flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <div>
                        <h3 className="font-semibold mb-0">Version history</h3>
                        <p className="text-sm text-secondary mb-0">
                            Published versions are immutable snapshots of compiled tag config.
                        </p>
                    </div>
                    <LemonButton type="secondary" size="small" icon={<IconRefresh />}>
                        Refresh versions
                    </LemonButton>
                </div>
                <LemonTable<TagVersionRow>
                    embedded
                    rowKey="id"
                    dataSource={config.versions}
                    columns={versionColumns}
                    nouns={['version', 'versions']}
                />
            </div>
        </div>
    )
}

const versionColumns = [
    {
        key: 'version',
        title: 'Version',
        render: () => (
            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">v{version.versionNumber}</span>
                    {version.environments.map((environment) => (
                        <LemonTag key={environment} size="small" type={environment === 'Live' ? 'success' : 'primary'}>
                            {environment}
                        </LemonTag>
                    ))}
                </div>
                <div className="text-sm truncate">{version.name}</div>
                <div className="text-xs text-secondary truncate">{version.description}</div>
            </div>
        ),
    },
    {
        key: 'created',
        title: 'Created',
        render: () => (
            <div>
                <div className="text-sm">{version.createdAt}</div>
                <div className="text-xs text-secondary">{version.createdBy}</div>
            </div>
        ),
    },
    {
        key: 'contents',
        title: 'Snapshot',
        render: (_: unknown, version: TagVersionRow) => (
            <div className="flex flex-wrap gap-1">
                <LemonTag size="small" type="default">
                    {version.tags} tags
                </LemonTag>
                <LemonTag size="small" type="default">
                    {version.triggers} triggers
                </LemonTag>
            </div>
        ),
    },
    {
        key: 'actions',
        title: '',
        align: 'right' as const,
        render: () => (
            <div className="flex justify-end gap-1">
                <LemonButton size="xsmall" type="secondary" icon={<IconPlay />}>
                    Preview
                </LemonButton>
                <LemonButton size="xsmall" type="secondary" icon={<IconUpload />}>
                    Publish
                </LemonButton>
            </div>
        ),
    },
]

function PublicationCard({
    title,
    versionNumber,
    description,
}: {
    title: string
    versionNumber?: number
    description: string
}): JSX.Element {
    return (
        <div className="border rounded bg-surface-primary p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
                <div className="font-semibold">{title}</div>
                <LemonTag size="small" type={versionNumber ? 'success' : 'muted'}>
                    {versionNumber ? `v${versionNumber}` : 'Unpublished'}
                </LemonTag>
            </div>
            <p className="text-sm text-secondary mb-0">{description}</p>
        </div>
    )
}

function WorkspaceChanges({ publication }: { publication: TagPublicationState }): JSX.Element {
    return (
        <div className="border rounded bg-surface-primary p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
                <div className="font-semibold">Workspace draft</div>
                <LemonTag
                    size="small"
                    type={publication.workspaceStatus === 'Unpublished changes' ? 'warning' : 'success'}
                >
                    {publication.workspaceStatus}
                </LemonTag>
            </div>
            <div className="text-xs text-secondary mb-2">Last live publish: {publication.lastPublishedAt}</div>
            <ul className="list-disc list-inside text-sm text-secondary space-y-1 mb-0">
                {publication.unpublishedChanges.map((change) => (
                    <li key={change}>{change}</li>
                ))}
            </ul>
        </div>
    )
}

const tagColumns = [
    {
        key: 'name',
        title: 'Tag',
        render: (_: unknown, tag: TagRow) => (
            <div className="flex items-start gap-2 min-w-0">
                <ProviderMark provider={tag.provider} />
                <div className="min-w-0">
                    <div className="font-medium truncate">{tag.name}</div>
                    <div className="text-xs text-secondary truncate">{tag.provider}</div>
                </div>
            </div>
        ),
    },
    {
        key: 'delivery',
        title: 'Delivery',
        render: (_: unknown, tag: TagRow) => <DeliveryTag delivery={tag.delivery} />,
    },
    {
        key: 'triggers',
        title: 'Triggers',
        render: (_: unknown, tag: TagRow) => (
            <div className="flex flex-wrap gap-1">
                {tag.triggers.map((trigger) => (
                    <LemonTag key={trigger} size="small" type="default">
                        {trigger}
                    </LemonTag>
                ))}
            </div>
        ),
    },
    {
        key: 'consent',
        title: 'Consent',
        render: (_: unknown, tag: TagRow) => <ConsentTag consent={tag.consent} />,
    },
    {
        key: 'activity',
        title: 'Activity',
        render: (_: unknown, tag: TagRow) => (
            <div>
                <div className="text-sm">{tag.lastFired}</div>
                <div className="text-xs text-secondary">{tag.fired7d} fires, 7 days</div>
            </div>
        ),
    },
    {
        key: 'matchRate',
        title: 'Match rate',
        align: 'right' as const,
        render: (_: unknown, tag: TagRow) => <span className="font-medium">{tag.matchRate}</span>,
    },
    {
        key: 'health',
        title: 'Health',
        render: (_: unknown, tag: TagRow) => (
            <div className="space-y-1">
                <HealthTag health={tag.health} />
                {tag.issue && <div className="text-xs text-secondary max-w-64">{tag.issue}</div>}
            </div>
        ),
    },
    {
        key: 'actions',
        title: '',
        align: 'right' as const,
        render: (_: unknown, tag: TagRow) => (
            <div className="flex justify-end gap-1">
                <LemonButton size="xsmall" type="secondary" icon={<IconPlay />} tooltip="Test tag" />
                <LemonButton size="xsmall" type="secondary" icon={<IconGear />} tooltip={`Configure ${tag.name}`} />
            </div>
        ),
    },
]

function EmptyTagsState(): JSX.Element {
    return (
        <div className="border rounded bg-surface-primary p-6" data-attr="tag-management-empty-state">
            <div className="max-w-2xl">
                <div className="inline-flex items-center justify-center size-10 rounded bg-fill-secondary mb-3">
                    <IconTarget className="text-xl text-secondary" />
                </div>
                <h3 className="text-lg font-semibold mb-1">No tags configured yet</h3>
                <p className="text-secondary mb-4">
                    Start with a provider template, import a GTM container, or create a reusable trigger before adding
                    destinations.
                </p>
                <div className="flex flex-wrap gap-2">
                    <LemonButton type="primary" icon={<IconPlus />}>
                        Add tag
                    </LemonButton>
                    <LemonButton type="secondary" icon={<IconUpload />}>
                        Import from GTM
                    </LemonButton>
                    <LemonButton type="secondary" icon={<IconFilter />}>
                        Add trigger
                    </LemonButton>
                </div>
            </div>
        </div>
    )
}

function ProviderPicker(): JSX.Element {
    return (
        <div className="space-y-4" data-attr="tag-management-provider-picker">
            <LemonBanner type="info">
                <BannerText
                    title="Choose a provider template"
                    description="Templates prefill required credentials, payload fields, consent gates, and diagnostics checks."
                />
            </LemonBanner>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {providers.map((provider) => (
                    <ProviderCard key={provider.id} provider={provider} />
                ))}
            </div>
        </div>
    )
}

function ProviderCard({ provider }: { provider: TagProvider }): JSX.Element {
    const disabled = provider.status === 'Coming soon'

    return (
        <div className="bg-surface-primary border rounded p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2 min-w-0">
                    <ProviderMark provider={provider.name} />
                    <div className="min-w-0">
                        <div className="font-semibold truncate">{provider.name}</div>
                        <div className="text-xs text-secondary">{provider.category}</div>
                    </div>
                </div>
                <ProviderStatusTag provider={provider} />
            </div>
            <p className="text-sm text-secondary mb-0 min-h-12">{provider.description}</p>
            <div className="flex flex-wrap gap-1">
                {provider.delivery.map((delivery) => (
                    <DeliveryTag key={delivery} delivery={delivery} />
                ))}
            </div>
            <LemonButton
                type={provider.recommended ? 'primary' : 'secondary'}
                size="small"
                fullWidth
                disabledReason={disabled ? 'Provider template is not available in this prototype' : undefined}
            >
                {disabled ? 'Coming soon' : 'Use template'}
            </LemonButton>
        </div>
    )
}

function AddTagConfiguration({ blocked }: { blocked: boolean }): JSX.Element {
    return (
        <div className="space-y-4" data-attr="tag-management-add-tag-config">
            <LemonBanner type={blocked ? 'warning' : 'success'}>
                <BannerText
                    title={blocked ? 'Consent mapping required before publishing' : 'Meta hybrid tag is ready to test'}
                    description={
                        blocked
                            ? 'This tag requires ads consent, but no advertising purpose is mapped for Ketch or Google Consent Mode.'
                            : 'Browser pixel and CAPI payloads share the same event ID and can be tested with recent purchase events.'
                    }
                />
            </LemonBanner>
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <div className="xl:col-span-2 border rounded bg-surface-primary p-4 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <h3 className="font-semibold mb-1">Meta purchase conversion</h3>
                            <p className="text-sm text-secondary mb-0">
                                Hybrid delivery with Pixel and Conversions API deduplication.
                            </p>
                        </div>
                        <HealthTag health={blocked ? 'warning' : 'healthy'} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <FieldPreview label="Pixel ID" value="128349857120398" />
                        <FieldPreview label="CAPI access token" value="Stored as encrypted secret" secure />
                        <FieldPreview label="Trigger" value="Purchase completed" />
                        <FieldPreview label="Event ID" value="{event.uuid}" />
                        <FieldPreview label="Value" value="{event.properties.value}" />
                        <FieldPreview label="Currency" value="{event.properties.currency ?? 'USD'}" />
                    </div>
                    <div className="border rounded bg-fill-secondary p-3">
                        <div className="flex items-center gap-2 font-medium mb-2">
                            <IconCode className="text-secondary" />
                            Payload preview
                        </div>
                        <pre className="text-xs overflow-auto whitespace-pre-wrap mb-0">
                            {`event_name: Purchase
event_id: {event.uuid}
action_source: website
user_data: email, phone, fbc, fbp
custom_data: value, currency, order_id`}
                        </pre>
                    </div>
                </div>
                <div className="border rounded bg-surface-primary p-4 space-y-3">
                    <h3 className="font-semibold mb-0">Publish checklist</h3>
                    <ChecklistItem checked label="Provider credentials saved" />
                    <ChecklistItem checked label="Trigger matches recent events" />
                    <ChecklistItem checked={!blocked} warning={blocked} label="Ads consent mapped" />
                    <ChecklistItem checked label="Browser and server event IDs match" />
                    <ChecklistItem checked={!blocked} warning={blocked} label="Test event can be sent" />
                    <div className="pt-2 flex flex-col gap-2">
                        <LemonButton
                            type="primary"
                            icon={<IconPlay />}
                            disabledReason={blocked ? 'Map ads consent first' : undefined}
                        >
                            Test with recent event
                        </LemonButton>
                        <LemonButton
                            type="secondary"
                            icon={<IconLock />}
                            disabledReason={blocked ? 'Resolve checklist warnings' : undefined}
                        >
                            Publish tag
                        </LemonButton>
                    </div>
                </div>
            </div>
        </div>
    )
}

function TriggersTab({ scenario }: { scenario: TagManagementScenario }): JSX.Element {
    const config = scenarios[scenario]

    if (config.triggerBuilder) {
        return <TriggerBuilder advanced={config.triggerBuilder === 'advanced'} />
    }

    return (
        <div className="space-y-4" data-attr="tag-management-triggers">
            <LemonBanner type="info">
                <BannerText
                    title="Triggers are reusable"
                    description="Attach the same event, page, or person trigger to browser and server tags so firing rules stay consistent."
                />
            </LemonBanner>
            <div className="bg-surface-primary border rounded">
                <div className="p-3 border-b flex items-center justify-between gap-3">
                    <div>
                        <h3 className="font-semibold mb-0">Trigger library</h3>
                        <p className="text-sm text-secondary mb-0">Conditions that decide when tags should run.</p>
                    </div>
                    <LemonButton type="primary" size="small" icon={<IconPlus />}>
                        Add trigger
                    </LemonButton>
                </div>
                <LemonTable<TriggerRow>
                    embedded
                    rowKey="id"
                    dataSource={config.triggers}
                    columns={[
                        {
                            key: 'name',
                            title: 'Trigger',
                            render: (_, trigger) => (
                                <div>
                                    <div className="font-medium">{trigger.name}</div>
                                    <div className="text-xs text-secondary">{trigger.source} source</div>
                                </div>
                            ),
                        },
                        {
                            key: 'conditions',
                            title: 'Conditions',
                            render: (_, trigger) => (
                                <div className="flex flex-wrap gap-1">
                                    {trigger.conditions.map((condition) => (
                                        <LemonTag key={condition} size="small" type="default">
                                            {condition}
                                        </LemonTag>
                                    ))}
                                </div>
                            ),
                        },
                        {
                            key: 'tagsUsing',
                            title: 'Tags',
                            align: 'right',
                            render: (_, trigger) => trigger.tagsUsing,
                        },
                        {
                            key: 'lastMatched',
                            title: 'Last matched',
                            render: (_, trigger) => trigger.lastMatched,
                        },
                        {
                            key: 'status',
                            title: 'Status',
                            render: (_, trigger) => (
                                <LemonTag size="small" type={trigger.status === 'Live' ? 'success' : 'muted'}>
                                    {trigger.status}
                                </LemonTag>
                            ),
                        },
                    ]}
                    nouns={['trigger', 'triggers']}
                />
            </div>
        </div>
    )
}

function TriggerBuilder({ advanced }: { advanced: boolean }): JSX.Element {
    return (
        <div
            className="space-y-4"
            data-attr={advanced ? 'tag-management-trigger-advanced' : 'tag-management-trigger-basic'}
        >
            <LemonBanner type={advanced ? 'warning' : 'info'}>
                <BannerText
                    title={advanced ? 'Advanced trigger with nested conditions' : 'Basic trigger setup'}
                    description={
                        advanced
                            ? 'This shows how nested AND/OR groups can graduate from the existing filter model when tags need GTM-like rules.'
                            : 'The MVP can reuse existing event/action/property filters for most tag firing rules.'
                    }
                />
            </LemonBanner>
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <div className="xl:col-span-2 border rounded bg-surface-primary p-4 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <FieldInput
                            label="Trigger name"
                            value={advanced ? 'High-value paid signup' : 'Purchase completed'}
                        />
                        <FieldInput label="Source" value={advanced ? 'Event and person properties' : 'Event'} />
                    </div>
                    <ConditionGroup
                        title={advanced ? 'Match all of these groups' : 'Run when'}
                        operator="AND"
                        conditions={
                            advanced
                                ? ['event = account created', 'properties.plan in pro, enterprise']
                                : ['event = purchase', 'properties.value > 0', 'properties.currency is set']
                        }
                    />
                    {advanced && (
                        <>
                            <ConditionGroup
                                title="At least one attribution signal"
                                operator="OR"
                                conditions={['utm_source is set', 'gclid is set', 'fbclid is set']}
                            />
                            <ConditionGroup
                                title="Exclude internal traffic"
                                operator="NOT"
                                conditions={['person.email contains @posthog.com', 'properties.$host = localhost']}
                            />
                        </>
                    )}
                    <div className="flex flex-wrap gap-2">
                        <LemonButton type="secondary" icon={<IconPlus />} size="small">
                            Add condition
                        </LemonButton>
                        <LemonButton type="secondary" icon={<IconListTree />} size="small">
                            Add group
                        </LemonButton>
                    </div>
                </div>
                <div className="border rounded bg-surface-primary p-4 space-y-3">
                    <h3 className="font-semibold mb-0">Recent matches</h3>
                    <MatchPreview event="purchase" status="Matched" time="3 min ago" />
                    <MatchPreview event="pageview" status="Skipped" time="6 min ago" />
                    <MatchPreview event="purchase" status="Matched" time="11 min ago" />
                    <LemonButton type="primary" icon={<IconPlay />} fullWidth>
                        Test trigger
                    </LemonButton>
                </div>
            </div>
        </div>
    )
}

function DiagnosticsTab({ scenario }: { scenario: TagManagementScenario }): JSX.Element {
    const config = scenarios[scenario]
    const issues = config.diagnostics
    const hasIssues = issues.length > 0

    return (
        <div className="space-y-4" data-attr="tag-management-diagnostics">
            <LemonBanner type={hasIssues ? 'warning' : 'success'}>
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 w-full">
                    <BannerText
                        title={
                            hasIssues
                                ? `${issues.length} diagnostic ${issues.length === 1 ? 'issue' : 'issues'} found`
                                : 'All recent checks passed'
                        }
                        description={
                            hasIssues
                                ? 'PostHog explains whether each tag fired, what payload was sent, and why a provider accepted or rejected it.'
                                : 'Recent browser and server test events fired with valid consent, deduplication, and payload mappings.'
                        }
                    />
                    <LemonButton type="secondary" size="small" icon={<IconRefresh />}>
                        Refresh checks
                    </LemonButton>
                </div>
            </LemonBanner>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <MetricCard label="Events checked" value={hasIssues ? '248' : '186'} />
                <MetricCard label="Browser fires" value={hasIssues ? '91%' : '100%'} />
                <MetricCard label="Server accepts" value={hasIssues ? '87%' : '100%'} />
                <MetricCard label="Payload complete" value={hasIssues ? '74%' : '98%'} />
            </div>
            {hasIssues ? (
                <div className="space-y-3">
                    {issues.map((issue) => (
                        <DiagnosticIssueCard key={issue.id} issue={issue} />
                    ))}
                </div>
            ) : (
                <AllClearChecks />
            )}
        </div>
    )
}

function DiagnosticIssueCard({ issue }: { issue: DiagnosticIssue }): JSX.Element {
    return (
        <div className="border rounded bg-surface-primary p-4">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                    <SeverityIcon severity={issue.severity} />
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                            <h3 className="font-semibold mb-0">{issue.title}</h3>
                            <LemonTag size="small" type={issue.severity === 'error' ? 'danger' : 'warning'}>
                                {issue.severity}
                            </LemonTag>
                        </div>
                        <div className="text-sm text-secondary">
                            {issue.tagName} on <code>{issue.eventName}</code>
                        </div>
                        <p className="text-sm mt-2 mb-0">{issue.summary}</p>
                    </div>
                </div>
                <div className="flex gap-1 shrink-0">
                    <LemonButton type="secondary" size="xsmall" icon={<IconPlay />}>
                        Test
                    </LemonButton>
                    <LemonButton type="secondary" size="xsmall" icon={<IconDatabase />}>
                        Logs
                    </LemonButton>
                </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                <StatusPanel title="Browser" status={issue.browserStatus} />
                <StatusPanel title="Server" status={issue.serverStatus} />
            </div>
            <div className="mt-4 border rounded bg-fill-secondary p-3">
                <div className="font-medium mb-2">Evidence</div>
                <ul className="list-disc list-inside text-sm text-secondary space-y-1 mb-0">
                    {issue.evidence.map((item) => (
                        <li key={item}>{item}</li>
                    ))}
                </ul>
            </div>
            <CodeFixRecommendationPanel issue={issue} />
        </div>
    )
}

function CodeFixRecommendationPanel({ issue }: { issue: DiagnosticIssue }): JSX.Element {
    const codeFix = issue.codeFix
    const isBlocked = codeFix.status === 'blocked'
    const isQueued = codeFix.status === 'queued'
    const prompt = buildCodeFixPrompt(issue)

    const copyPrompt = (): void => {
        void navigator.clipboard?.writeText(prompt)
    }

    const openPostHogCode = (): void => {
        window.open(`posthog-code://new?prompt=${encodeURIComponent(prompt)}`, '_blank')
    }

    return (
        <div className="mt-3 border rounded bg-surface-primary overflow-hidden">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 p-3 border-b bg-fill-secondary">
                <div className="flex items-start gap-2 min-w-0">
                    <IconSparkles className="text-ai text-base shrink-0 mt-0.5" />
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">Recommended fix</span>
                            <CodeFixStatusTag status={codeFix.status} />
                            <LemonTag size="small" type="muted">
                                {codeFix.confidence} confidence
                            </LemonTag>
                        </div>
                        <p className="text-sm text-secondary mb-0 mt-1">{issue.remediation}</p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-1.5 shrink-0">
                    <LemonButton
                        type="secondary"
                        size="xsmall"
                        icon={<IconCopy />}
                        onClick={copyPrompt}
                        disabledReason={isQueued ? 'Task is being created' : undefined}
                    >
                        Copy task
                    </LemonButton>
                    <LemonButton
                        type="primary"
                        size="xsmall"
                        icon={<IconLogomark />}
                        sideIcon={<IconExternal />}
                        onClick={openPostHogCode}
                        loading={isQueued}
                        disabledReason={isBlocked ? codeFix.blockedReason : undefined}
                    >
                        {isQueued ? 'Creating task' : 'Open in PostHog Code'}
                    </LemonButton>
                </div>
            </div>
            <div className="p-3 space-y-3">
                {isBlocked && codeFix.blockedReason && (
                    <LemonBanner type="warning">
                        <BannerText title="Human decision needed" description={codeFix.blockedReason} />
                    </LemonBanner>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                        <div className="text-xs font-semibold text-secondary uppercase mb-1">Repository</div>
                        <div className="text-sm font-mono break-words">{codeFix.repository}</div>
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-secondary uppercase mb-1">Fix surfaces</div>
                        <div className="flex flex-wrap gap-1">
                            {codeFix.surfaces.map((surface) => (
                                <LemonTag key={surface} size="small" type="default">
                                    {surface}
                                </LemonTag>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="border rounded bg-fill-secondary p-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-secondary uppercase mb-2">
                        <IconCode className="text-base" />
                        Draft PostHog Code task
                    </div>
                    <div className="text-sm whitespace-pre-wrap break-words">{codeFix.prompt}</div>
                </div>
                <div>
                    <div className="text-xs font-semibold text-secondary uppercase mb-1">Acceptance checks</div>
                    <ul className="list-disc list-inside text-sm text-secondary space-y-1 mb-0">
                        {codeFix.acceptance.map((item) => (
                            <li key={item}>{item}</li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    )
}

function CodeFixStatusTag({ status }: { status: CodeFixRecommendation['status'] }): JSX.Element {
    const statusConfig: Record<
        CodeFixRecommendation['status'],
        { label: string; type: 'success' | 'warning' | 'danger' | 'primary' }
    > = {
        ready: { label: 'Ready', type: 'success' },
        'needs-review': { label: 'Needs review', type: 'warning' },
        blocked: { label: 'Blocked', type: 'danger' },
        queued: { label: 'Task queued', type: 'primary' },
    }
    const config = statusConfig[status]

    return (
        <LemonTag size="small" type={config.type}>
            {config.label}
        </LemonTag>
    )
}

function buildCodeFixPrompt(issue: DiagnosticIssue): string {
    return [
        issue.codeFix.prompt,
        '',
        `Tag: ${issue.tagName}`,
        `Event: ${issue.eventName}`,
        `Browser status: ${issue.browserStatus}`,
        `Server status: ${issue.serverStatus}`,
        '',
        'Evidence:',
        ...issue.evidence.map((item) => `- ${item}`),
        '',
        'Acceptance checks:',
        ...issue.codeFix.acceptance.map((item) => `- ${item}`),
    ].join('\n')
}

function ImportsTab({ scenario }: { scenario: TagManagementScenario }): JSX.Element {
    const config = scenarios[scenario]
    const preview = config.importPreview

    if (!preview) {
        return <ImportDropzone />
    }

    return (
        <div className="space-y-4" data-attr="tag-management-imports">
            <ImportDropzone compact />
            <ImportPreviewPanel preview={preview} />
        </div>
    )
}

function ImportDropzone({ compact = false }: { compact?: boolean }): JSX.Element {
    return (
        <div className="border rounded bg-surface-primary p-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex items-start gap-3">
                    <div className="size-10 rounded bg-fill-secondary flex items-center justify-center shrink-0">
                        <IconUpload className="text-xl text-secondary" />
                    </div>
                    <div>
                        <h3 className="font-semibold mb-1">Import from GTM</h3>
                        <p className="text-sm text-secondary mb-0">
                            Upload a container JSON export. PostHog converts supported tags into disabled drafts and
                            reports unsupported templates before anything is applied.
                        </p>
                    </div>
                </div>
                <LemonButton type={compact ? 'secondary' : 'primary'} icon={<IconUpload />}>
                    Choose export
                </LemonButton>
            </div>
        </div>
    )
}

function ImportPreviewPanel({ preview }: { preview: ImportPreview }): JSX.Element {
    const isInvalid = preview.status === 'invalid'
    const hasWarnings = preview.status === 'mixed'

    return (
        <div className="border rounded bg-surface-primary p-4">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-4">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold mb-0">{preview.filename}</h3>
                        <LemonTag size="small" type={isInvalid ? 'danger' : hasWarnings ? 'warning' : 'success'}>
                            {isInvalid ? 'Invalid' : hasWarnings ? 'Review required' : 'Ready to apply'}
                        </LemonTag>
                    </div>
                    <p className="text-sm text-secondary mb-0">
                        {isInvalid
                            ? 'The import could not be parsed.'
                            : 'Review the conversion plan before creating disabled draft tags.'}
                    </p>
                </div>
                <LemonButton
                    type="primary"
                    icon={<IconCheck />}
                    disabledReason={isInvalid ? 'Fix the export file and parse again' : undefined}
                >
                    Apply as drafts
                </LemonButton>
            </div>
            {isInvalid && preview.error ? (
                <LemonBanner type="error">{preview.error}</LemonBanner>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                        <MetricCard label="Supported tags" value={String(preview.supportedTags)} />
                        <MetricCard label="Triggers" value={String(preview.triggers)} />
                        <MetricCard label="Variables" value={String(preview.variables)} />
                    </div>
                    {preview.warnings.length > 0 && (
                        <ImportList title="Needs review" tone="warning" items={preview.warnings} />
                    )}
                    {preview.unsupported.length > 0 && (
                        <ImportList title="Unsupported" tone="danger" items={preview.unsupported} />
                    )}
                    {preview.warnings.length === 0 && preview.unsupported.length === 0 && (
                        <LemonBanner type="success">
                            All parsed tags can be mapped to PostHog-native providers and triggers.
                        </LemonBanner>
                    )}
                </>
            )}
        </div>
    )
}

function MetricsSummary({ tags, diagnostics }: { tags: TagRow[]; diagnostics: DiagnosticIssue[] }): JSX.Element {
    const activeTags = tags.filter((tag) => tag.health !== 'disabled' && tag.health !== 'draft')
    const serverTags = tags.filter((tag) => tag.delivery === 'Server' || tag.delivery === 'Hybrid')
    const browserTags = tags.filter((tag) => tag.delivery === 'Browser' || tag.delivery === 'Hybrid')

    return (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <MetricCard label="Active tags" value={String(activeTags.length)} />
            <MetricCard label="Browser tags" value={String(browserTags.length)} />
            <MetricCard label="Server tags" value={String(serverTags.length)} />
            <MetricCard
                label="Open issues"
                value={String(diagnostics.length)}
                tone={diagnostics.length ? 'warning' : 'success'}
            />
        </div>
    )
}

function MetricCard({
    label,
    value,
    tone = 'default',
}: {
    label: string
    value: string
    tone?: 'default' | 'success' | 'warning'
}): JSX.Element {
    return (
        <div className="border rounded bg-surface-primary p-3">
            <div className="text-xs text-secondary mb-1">{label}</div>
            <div
                className={
                    tone === 'warning'
                        ? 'text-xl font-semibold text-warning'
                        : tone === 'success'
                          ? 'text-xl font-semibold text-success'
                          : 'text-xl font-semibold'
                }
            >
                {value}
            </div>
        </div>
    )
}

function ProviderMark({ provider }: { provider: string }): JSX.Element {
    const icon =
        provider.includes('Google') || provider.includes('GTM') ? (
            <IconGlobe />
        ) : provider.includes('Server') ? (
            <IconServer />
        ) : provider.includes('TikTok') ? (
            <IconPlay />
        ) : provider.includes('LinkedIn') ? (
            <IconDatabase />
        ) : (
            <IconTarget />
        )

    return (
        <div className="size-8 rounded bg-fill-secondary border flex items-center justify-center shrink-0 text-secondary">
            {icon}
        </div>
    )
}

function ProviderStatusTag({ provider }: { provider: TagProvider }): JSX.Element {
    if (provider.status === 'Ready') {
        return (
            <LemonTag size="small" type="success">
                Ready
            </LemonTag>
        )
    }
    if (provider.status === 'Needs template') {
        return (
            <LemonTag size="small" type="warning">
                Needs template
            </LemonTag>
        )
    }
    return (
        <LemonTag size="small" type="muted">
            Coming soon
        </LemonTag>
    )
}

function DeliveryTag({ delivery }: { delivery: DeliveryMode }): JSX.Element {
    const icon = delivery === 'Browser' ? <IconGlobe /> : delivery === 'Server' ? <IconServer /> : <IconSparkles />
    return (
        <LemonTag size="small" type={delivery === 'Hybrid' ? 'primary' : 'default'} icon={icon}>
            {delivery}
        </LemonTag>
    )
}

function ConsentTag({ consent }: { consent: ConsentStatus }): JSX.Element {
    const type =
        consent === 'Granted' || consent === 'Not required'
            ? 'success'
            : consent === 'Denied' || consent === 'Missing'
              ? 'danger'
              : 'warning'

    return (
        <LemonTag size="small" type={type} icon={consent === 'Granted' ? <IconShield /> : <IconWarning />}>
            {consent}
        </LemonTag>
    )
}

function HealthTag({ health }: { health: TagHealth }): JSX.Element {
    const props: Record<
        TagHealth,
        { label: string; type: 'success' | 'warning' | 'danger' | 'muted'; icon: JSX.Element }
    > = {
        healthy: { label: 'Healthy', type: 'success', icon: <IconCheck /> },
        warning: { label: 'Needs attention', type: 'warning', icon: <IconWarning /> },
        error: { label: 'Broken', type: 'danger', icon: <IconX /> },
        draft: { label: 'Draft', type: 'muted', icon: <IconInfo /> },
        disabled: { label: 'Disabled', type: 'muted', icon: <IconLock /> },
    }
    const healthProps = props[health]
    return (
        <LemonTag size="small" type={healthProps.type} icon={healthProps.icon}>
            {healthProps.label}
        </LemonTag>
    )
}

function BannerText({ title, description }: { title: string; description: string }): JSX.Element {
    return (
        <div>
            <div className="font-semibold">{title}</div>
            <div className="text-sm">{description}</div>
        </div>
    )
}

function FieldPreview({
    label,
    value,
    secure = false,
}: {
    label: string
    value: string
    secure?: boolean
}): JSX.Element {
    return (
        <div className="border rounded bg-fill-secondary p-3">
            <div className="text-xs text-secondary mb-1">{label}</div>
            <div className="font-medium break-words flex items-center gap-1">
                {secure && <IconLock className="text-secondary" />}
                <span>{value}</span>
            </div>
        </div>
    )
}

function FieldInput({ label, value }: { label: string; value: string }): JSX.Element {
    return (
        <div>
            <label className="text-xs font-semibold text-secondary block mb-1">{label}</label>
            <LemonInput value={value} onChange={() => null} fullWidth />
        </div>
    )
}

function ChecklistItem({
    checked,
    warning = false,
    label,
}: {
    checked: boolean
    warning?: boolean
    label: string
}): JSX.Element {
    return (
        <div className="flex items-center gap-2 text-sm">
            <span
                className={
                    checked
                        ? 'size-5 rounded-full bg-success-highlight text-success flex items-center justify-center shrink-0'
                        : warning
                          ? 'size-5 rounded-full bg-warning-highlight text-warning flex items-center justify-center shrink-0'
                          : 'size-5 rounded-full bg-fill-secondary text-secondary flex items-center justify-center shrink-0'
                }
            >
                {checked ? <IconCheck /> : warning ? <IconWarning /> : <IconInfo />}
            </span>
            <span>{label}</span>
        </div>
    )
}

function ConditionGroup({
    title,
    operator,
    conditions,
}: {
    title: string
    operator: 'AND' | 'OR' | 'NOT'
    conditions: string[]
}): JSX.Element {
    return (
        <div className="border rounded bg-fill-secondary p-3">
            <div className="flex items-center gap-2 mb-3">
                <LemonTag size="small" type={operator === 'NOT' ? 'danger' : operator === 'OR' ? 'warning' : 'primary'}>
                    {operator}
                </LemonTag>
                <div className="font-medium">{title}</div>
            </div>
            <div className="space-y-2">
                {conditions.map((condition) => (
                    <div
                        key={condition}
                        className="flex items-center gap-2 bg-surface-primary border rounded px-3 py-2"
                    >
                        <IconFilter className="text-secondary shrink-0" />
                        <span className="text-sm break-words">{condition}</span>
                    </div>
                ))}
            </div>
        </div>
    )
}

function MatchPreview({
    event,
    status,
    time,
}: {
    event: string
    status: 'Matched' | 'Skipped'
    time: string
}): JSX.Element {
    return (
        <div className="border rounded bg-fill-secondary p-3">
            <div className="flex items-center justify-between gap-2">
                <code className="text-sm">{event}</code>
                <LemonTag size="small" type={status === 'Matched' ? 'success' : 'muted'}>
                    {status}
                </LemonTag>
            </div>
            <div className="text-xs text-secondary mt-1">{time}</div>
        </div>
    )
}

function SeverityIcon({ severity }: { severity: DiagnosticIssue['severity'] }): JSX.Element {
    const className =
        severity === 'success'
            ? 'bg-success-highlight text-success'
            : severity === 'warning'
              ? 'bg-warning-highlight text-warning'
              : 'bg-danger-highlight text-danger'
    const icon = severity === 'success' ? <IconCheck /> : severity === 'warning' ? <IconWarning /> : <IconX />

    return <div className={`size-7 rounded-full flex items-center justify-center shrink-0 ${className}`}>{icon}</div>
}

function StatusPanel({ title, status }: { title: string; status: string }): JSX.Element {
    const good = status === 'Fired' || status === 'Sent'
    const skipped = status === 'Skipped' || status === 'Not configured'

    return (
        <div className="border rounded bg-fill-secondary p-3">
            <div className="text-xs text-secondary mb-1">{title}</div>
            <div className="flex items-center gap-2">
                <LemonTag size="small" type={good ? 'success' : skipped ? 'muted' : 'danger'}>
                    {status}
                </LemonTag>
            </div>
        </div>
    )
}

function AllClearChecks(): JSX.Element {
    const checks = [
        'Browser pixel request observed',
        'Server conversion accepted',
        'Consent snapshot included required purposes',
        'Browser and server event IDs deduplicated',
        'Required match fields were present',
    ]

    return (
        <div className="border rounded bg-surface-primary p-4">
            <div className="font-semibold mb-3">Latest test event</div>
            <div className="space-y-2">
                {checks.map((check) => (
                    <div key={check} className="flex items-center gap-2 text-sm">
                        <span className="size-5 rounded-full bg-success-highlight text-success flex items-center justify-center shrink-0">
                            <IconCheck />
                        </span>
                        <span>{check}</span>
                    </div>
                ))}
            </div>
        </div>
    )
}

function ImportList({
    title,
    tone,
    items,
}: {
    title: string
    tone: 'warning' | 'danger'
    items: string[]
}): JSX.Element {
    return (
        <div className="border rounded bg-fill-secondary p-3 mb-3">
            <div className="flex items-center gap-2 font-medium mb-2">
                {tone === 'warning' ? <IconWarning className="text-warning" /> : <IconX className="text-danger" />}
                <span>{title}</span>
            </div>
            <ul className="list-disc list-inside text-sm text-secondary space-y-1 mb-0">
                {items.map((item) => (
                    <li key={item}>{item}</li>
                ))}
            </ul>
        </div>
    )
}
