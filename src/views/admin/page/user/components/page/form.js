export default function() {
    return {
        items: [
            {
                label: () => '搜索账户',
                prop: 'searchText',
                type: 'input',
                options: {
                    placeholder: '按登录账户模糊查询',
                    allowClear: true,
                    pressEnter: true
                }
            }
        ]
    }
}