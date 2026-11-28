export default function() {
    return {
        items: [
            {
                label: () => '搜索备份名',
                prop: 'searchText',
                type: 'input',
                options: {
                    placeholder: '按备份文件名模糊查询',
                    allowClear: true,
                    pressEnter: true
                }
            }
        ]
    }
}