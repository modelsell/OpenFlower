import { h } from "vue"
import { SvgIcon } from "@/components/common"
export const wishRenderIcon = (name: string) => {
    return () => {
        return h(SvgIcon, {
            icon: name
        },)
    }
}