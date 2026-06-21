import type { Meta, StoryObj } from '@storybook/react'

import { TagManagementShowcase } from './TagManagementShowcase'

const meta: Meta<typeof TagManagementShowcase> = {
    title: 'Products/Tag management',
    component: TagManagementShowcase,
    parameters: {
        layout: 'fullscreen',
        viewMode: 'story',
        mockDate: '2026-06-20',
        testOptions: {
            waitForSelector: '[data-attr="tag-management-tabs"]',
        },
    },
}

export default meta

type Story = StoryObj<typeof TagManagementShowcase>

export const EmptyState: Story = {
    args: {
        scenario: 'empty',
    },
}

export const TagsHealthy: Story = {
    args: {
        scenario: 'tags-healthy',
    },
}

export const TagsWithIssues: Story = {
    args: {
        scenario: 'tags-with-issues',
    },
}

export const AddTagProviderPicker: Story = {
    args: {
        scenario: 'add-tag-provider-picker',
    },
}

export const AddTagMetaHybridConfigured: Story = {
    args: {
        scenario: 'add-tag-meta-hybrid-configured',
    },
}

export const AddTagConsentBlocked: Story = {
    args: {
        scenario: 'add-tag-consent-blocked',
    },
}

export const VersionsPublishing: Story = {
    args: {
        scenario: 'versions-publishing',
    },
}

export const AddTriggerBasic: Story = {
    args: {
        scenario: 'add-trigger-basic',
    },
}

export const AddTriggerAdvancedConditions: Story = {
    args: {
        scenario: 'add-trigger-advanced-conditions',
    },
}

export const DiagnosticsAllClear: Story = {
    args: {
        scenario: 'diagnostics-all-clear',
    },
}

export const DiagnosticsPixelDidNotFire: Story = {
    args: {
        scenario: 'diagnostics-pixel-did-not-fire',
    },
}

export const DiagnosticsConsentDenied: Story = {
    args: {
        scenario: 'diagnostics-consent-denied',
    },
}

export const DiagnosticsProviderRejected: Story = {
    args: {
        scenario: 'diagnostics-provider-rejected',
    },
}

export const DiagnosticsPayloadIncomplete: Story = {
    args: {
        scenario: 'diagnostics-payload-incomplete',
    },
}

export const DiagnosticsDeduplicationMissing: Story = {
    args: {
        scenario: 'diagnostics-deduplication-missing',
    },
}

export const ImportGTMReadyToApply: Story = {
    args: {
        scenario: 'import-gtm-ready-to-apply',
    },
}

export const ImportGTMMixedSupport: Story = {
    args: {
        scenario: 'import-gtm-mixed-support',
    },
}

export const ImportGTMInvalidFile: Story = {
    args: {
        scenario: 'import-gtm-invalid-file',
    },
}

export const LoadingState: Story = {
    args: {
        scenario: 'loading',
    },
}

export const MobileNarrow: Story = {
    args: {
        scenario: 'mobile-narrow',
    },
    parameters: {
        viewport: { width: 390, height: 900 },
    },
}
