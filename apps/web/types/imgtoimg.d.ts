declare namespace imgtoimg {
	interface controlnet {
		id: number
		createdAt: string
		updatedAt: string
		deletedAt: null
		name: string
		desc: string
		module: null
		order: number
		status: number
		presetConfig: PresetConfig
	}

	interface PresetConfig {
		model: string
		module: string
		weight: number
		lowvram: boolean
		input_image: string
		resize_mode: number
		threshold_a: number
		threshold_b: number
		control_mode: number
		guidance_end: number
		pixel_perfect: boolean
		processor_res: number
		guidance_start: number
	}
	interface RootObject {
		id: number
		createdAt: string
		updatedAt: string
		deletedAt: null
		imgUrl: string
		order: number
		type: string
		status: number
		name: string
		prompt: string
		negative_prompt: string
		restore_faces: number
		cfg_scale: number
		tiling: number
		sampler_name: string
		steps: number
		width: number
		height: number
		seed: number
		denoisingStrength: number
		loraId: string
		controlnetId: string
		modelCateId: number
		stableDiffusionModelId: number
		sdVaeModelId: number
		modelCate: ModelCate
		controlnet: Controlnet[]
		lora: Lora[]
		stable_diffusion_model: Lora
		sd_vae_model: Lora
	}

	interface Lora {
		id: number
		createdAt: string
		updatedAt: string
		deletedAt: null
		imgUrl: null
		name: string
		nameAlias: null
		ossPath: string
		order: null
		status: string
		etag: string
		type: string
	}

	interface Controlnet {
		id: number
		createdAt: string
		updatedAt: string
		deletedAt: null
		name: string
		desc: string
		module: null
		order: number
		status: number
		presetConfig: PresetConfig
	}

	interface PresetConfig {
		model: string
		module: string
		weight: number
		lowvram: boolean
		input_image: string
		resize_mode: number
		threshold_a: number
		threshold_b: number
		control_mode: number
		guidance_end: number
		pixel_perfect: boolean
		processor_res: number
		guidance_start: number
	}

	interface ModelCate {
		id: number
		createdAt: string
		updatedAt: string
		deletedAt: null
		imgUrl: string
		order: number
		name: string
		pid: number
		status: number
	}
}
