export default function() {
    return {
        items: [
            {
                label: () => '搜索节点',
                prop: 'searchText',
                type: 'input',
                options: {
                    placeholder: '按节点名 / 账户 / 桶 / 域名模糊查询',
                    allowClear: true,
                    pressEnter: true
                }
            }
        ]
    }
}
