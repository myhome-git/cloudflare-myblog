import useRequest from './useRequest'
import{ getType } from '@/utils/utils'
export function createApi(option){
    const req = {}
    const methods = ['get', 'post', 'put', 'delete']
    Object.keys(option).forEach((key) => {
        req[key] = (data, config) => {
            const value = option[key]
            const defaultConf = {
                url: value,
                method: methods.includes(key) ? key : 'post',
                data
            }
            if(getType(value) === 'object'){
                Object.assign(defaultConf, value)
            }
            Object.assign(defaultConf, config)
            defaultConf.url = `${process.env.API_PATH}${defaultConf.url}`
            return useRequest(defaultConf)
        }
    })
    return req
}
export default { createApi }