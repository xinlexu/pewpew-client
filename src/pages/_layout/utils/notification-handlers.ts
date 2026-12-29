import i18n from 'i18next'

import { showNotice } from '@/services/notice-service'
import type { TranslationKey } from '@/types/translation-key'

type NoticeType = 'success' | 'error'

// Backend events that carry their own message.
const RAW_ERRORS = new Set([
  'import_sub_url::error',
  'set_config::error',
  'reactivate_profiles::error',
  'update_failed',
])

const NOTICES: Record<string, [NoticeType, TranslationKey]> = {
  'import_sub_url::ok': [
    'success',
    'shared.feedback.notifications.importSubscriptionSuccess',
  ],
  update_with_clash_proxy: [
    'success',
    'settings.feedback.notifications.updater.withClashProxySuccess',
  ],
  update_failed_even_with_clash: [
    'error',
    'settings.feedback.notifications.updater.withClashProxyFailed',
  ],
  'config_core::change_success': [
    'success',
    'settings.feedback.notifications.clash.changeSuccess',
  ],
  'config_core::change_error': [
    'error',
    'settings.feedback.notifications.clash.changeFailed',
  ],
  'config_validate::boot_error': [
    'error',
    'shared.feedback.validation.config.bootFailed',
  ],
  'config_validate::core_change': [
    'error',
    'shared.feedback.validation.config.coreChangeFailed',
  ],
  'config_validate::error': [
    'error',
    'shared.feedback.validation.config.failed',
  ],
  'config_validate::process_terminated': [
    'error',
    'shared.feedback.validation.config.processTerminated',
  ],
  'config_validate::stdout_error': [
    'error',
    'shared.feedback.validation.config.failed',
  ],
  'config_validate::script_error': [
    'error',
    'shared.feedback.validation.script.fileError',
  ],
  'config_validate::script_syntax_error': [
    'error',
    'shared.feedback.validation.script.syntaxError',
  ],
  'config_validate::script_missing_main': [
    'error',
    'shared.feedback.validation.script.missingMain',
  ],
  'config_validate::file_not_found': [
    'error',
    'shared.feedback.validation.script.fileNotFound',
  ],
  'config_validate::yaml_syntax_error': [
    'error',
    'shared.feedback.validation.yaml.syntaxError',
  ],
  'config_validate::yaml_read_error': [
    'error',
    'shared.feedback.validation.yaml.readError',
  ],
  'config_validate::yaml_mapping_error': [
    'error',
    'shared.feedback.validation.yaml.mappingError',
  ],
  'config_validate::yaml_key_error': [
    'error',
    'shared.feedback.validation.yaml.keyError',
  ],
  'config_validate::yaml_error': [
    'error',
    'shared.feedback.validation.yaml.generalError',
  ],
  'config_validate::merge_syntax_error': [
    'error',
    'shared.feedback.validation.merge.syntaxError',
  ],
  'config_validate::merge_mapping_error': [
    'error',
    'shared.feedback.validation.merge.mappingError',
  ],
  'config_validate::merge_key_error': [
    'error',
    'shared.feedback.validation.merge.keyError',
  ],
  'config_validate::merge_error': [
    'error',
    'shared.feedback.validation.merge.generalError',
  ],
}

// These never showed the backend's detail.
const WITHOUT_DETAIL = new Set([
  'import_sub_url::ok',
  'config_validate::process_terminated',
])

export const handleNoticeMessage = (status: string, msg: string) => {
  if (RAW_ERRORS.has(status)) {
    showNotice.error(msg)
    return
  }
  const notice = NOTICES[status]
  if (!notice) {
    console.warn(`未处理的通知状态: ${status}`)
    return
  }
  const [type, key] = notice
  const translate = i18n.t as (key: TranslationKey) => string
  const text = translate(key)
  showNotice[type](WITHOUT_DETAIL.has(status) ? text : `${text} ${msg}`)
}
