import post from "@/utils/request";
export default class AccreditAPI {
	static setAccredit(configVal: string) {
		return post({
			url: "/config/setKey",
			data: { configVal },
		});
	}
}
