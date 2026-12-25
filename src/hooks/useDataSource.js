import { reactive } from 'vue'
import { getType } from '@/utils/utils'
import api from './useDataSourceApi'
import { createApi } from './useApi'
export default function(config = {}) {
    const dataSource = reactive({})
    const allConfig = {}

    const result = dataSourceDispatch(config)
    async function dataSourceDispatch(config = {}) {
        Object.keys(config).forEach((name) => {
            allConfig[name] = config[name]
        })
        const pp = []
        Object.keys(allConfig).forEach((name) => {
            const value = allConfig[name]
            const type = getType(value)
            if(type === 'string'){
                dataSource[name] = value
            }else if(type === 'object'){
                dataSource[name] = []
                pp.push(
                    getRequest(value).then((res = []) => {
                        dataSource[name] = res
                    })
                )
            }
        })
        await Promise.all(pp)
        return Promise.resolve(dataSource)
    }

    function getRequest(option = {}) {
        if(option.api){
            if (typeof option.api === 'function') {
                return Promise.resolve(option.api(option)).catch(() => [])
            }
            const api = createApi({ list: option.api })
            return Promise.resolve(api.list(option.data || option.params)).catch(() => [])
        } else if(option.type === 'lov'){
            return api[option.type](option.data || option.params).then((res) => {
                return res || []
            }).catch(() => [])
        } else if(option.type === 'lovHeader'){
            return api[option.type](option.data || option.params).then((res) => {
                return res.content || {}
            }).catch(() => ({}))
        } else if(option.type === 'attr'){
            const params = option.data || option.params || {}
            if(!params.type || !params.code){
                return Promise.resolve([])
            }
            return api[option.type](params).then((res) => {
                return res || []
            }).catch(() => [])
        } else if(option.type === 'base_data_type'){
            return api[option.type](option.data || option.params).then((res = []) => {
                return res.map((item) => ({
                    ...item,
                    label: item.code_name || item.code,
                    value: item.code
                }))
            }).catch(() => [])
        }
        return Promise.resolve(option || [])
    }

    return {
        dataSource,
        dataSourceDispatch,
        then(fn) {
            return result.then(fn)
        },
        refreshDataSource(names) {
            if(typeof names === 'string'){
                return getRequest(allConfig[names]).then((res) => {
                    dataSource[names] = res
                    return dataSource
                })
            }else if(names instanceof Array) {
                const pp = []
                names.forEach((name) => {
                    pp.push(
                        getRequest(allConfig[name]).then((res) => {
                            dataSource[name] = res
                        })
                    )
                })
                return Promise.all(pp).then(() => {
                    return dataSource
                })
            }
        }
    }
}