export default function() {
    return {
        items: [
            {
                label: () => '关键字',
                prop: 'searchText',
                type: 'input',
                options: {
                    placeholder: '按类型 / 键 / 值 / 备注模糊查询',
                    allowClear: true,
                    pressEnter: true
                }
            }
        ]
    }
}