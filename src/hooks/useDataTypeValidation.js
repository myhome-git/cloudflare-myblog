const LABELS = {
    string: '字符串',
    number: '数字',
    boolean: '布尔',
    date: '日期',
    datetime: '日期时间',
    timestamp: '时间戳',
    json: 'JSON'
}

const validators = {
    string: (v) => typeof v === 'string',
    number: (v) => v !== '' && Number.isFinite(Number(v)),
    boolean: (v) => /^(true|false|1|0)$/i.test(String(v)),
    date: (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v).toISOString().startsWith(v),
    datetime: (v) => /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(v) && !Number.isNaN(Date.parse(v.replace(' ', 'T'))),
    timestamp: (v) => /^\d+$/.test(String(v)),
    json: (v) => {
        if (typeof v === 'object' && v !== null) {
            return true
        }
        try {
            JSON.parse(v)
            return true
        } catch {
            return false
        }
    }
}

const normalize = (type) => (typeof type === 'string' ? type.trim().toLowerCase() : '')

export default function useDataTypeValidation() {
    function validate(value, dataType) {
        const type = normalize(dataType)
        const check = validators[type]
        if (!check) {
            return { valid: true, message: '' }
        }
        const empty = value === null || value === undefined || value === ''
        const valid = empty || !!check(value)
        return {
            valid,
            message: valid ? '' : `请输入合法的${LABELS[type] || type}类型数据`
        }
    }

    return {
        validators,
        getValidator: (dataType) => validators[normalize(dataType)],
        isValid: (value, dataType) => validate(value, dataType).valid,
        validate
    }
}
