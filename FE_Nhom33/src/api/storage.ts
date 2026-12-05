import axios from 'axios'

const SERVER_URL = `${import.meta.env.VITE_SERVER_URL ?? ""}`
const CLOUDINARY_URL = `${import.meta.env.VITE_CLOUDINARY_URL ?? ""}`
const ENV_CLOUD_NAME = `${import.meta.env.VITE_CLOUD_NAME ?? ""}`
const ENV_API_KEY = `${import.meta.env.VITE_CLOUDINARY_API_KEY ?? ""}`
const ENV_API_SECRET = `${import.meta.env.VITE_CLOUDINARY_API_SECRET ?? ""}`

export type CloudinaryResourceType = "image" | "video" | "raw"

export interface CloudinaryUploadResult {
    result: boolean
    url: string
    publicId: string
    resourceType: CloudinaryResourceType
}

const getCloudNameFromUrl = () => {
    const match = CLOUDINARY_URL.match(/res\.cloudinary\.com\/([^/]+)/)
    return match?.[1] ?? ""
}

const sha1Hex = async (input: string) => {
    const data = new TextEncoder().encode(input)
    const hashBuffer = await crypto.subtle.digest("SHA-1", data)
    return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
}

const createLocalSignature = async (folder: string) => {
    const cloudName = ENV_CLOUD_NAME || getCloudNameFromUrl()
    if (!cloudName || !ENV_API_KEY || !ENV_API_SECRET) return null

    const timestamp = Math.floor(Date.now() / 1000)
    const signature = await sha1Hex(`folder=${folder}&timestamp=${timestamp}${ENV_API_SECRET}`)
    return {
        signature,
        api_key: ENV_API_KEY,
        cloud_name: cloudName,
        timestamp,
        folder,
        result: true,
    }
}

export const storageApi = {
    getUploadUrl: async (folder: string, fileName: string, contentType: string) => {
        if (SERVER_URL && SERVER_URL !== "undefined") {
            try {
                const response = await axios.get(`${SERVER_URL}/get-upload-url?folder=${folder}&fileName=${fileName}&contentType=${contentType}`)
                const data = typeof response.data === "string" ? JSON.parse(response.data) : response.data
                if (data?.result) {
                    return data as {
                        signature: string
                        api_key: string
                        cloud_name: string
                        result: boolean
                    }
                }
            } catch {
                // Fall back to local signature
            }
        }

        const local = await createLocalSignature(folder)
        if (local) return local

        return {
            signature: "",
            api_key: "",
            cloud_name: "",
            result: false
        }
    },
    getMultipleUploadUrls: async (folder: string, fileNames: string[], contentType: string) => {
        if (SERVER_URL && SERVER_URL !== "undefined") {
            try {
                const response = await axios.get(`${SERVER_URL}/upload/upload-multiple-attachment`, {
                    params: { folder, fileName: fileNames, contentType },
                    paramsSerializer: (params) => {
                        const searchParams = new URLSearchParams();
                        searchParams.append("folder", params.folder);
                        searchParams.append("contentType", params.contentType);
                        params.fileName.forEach((name: string) => {
                            searchParams.append("fileName", name);
                        });
                        return searchParams.toString();
                    }
                })
                const data = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
                if (data?.result) {
                    return data as {
                        result: boolean;
                        signatures: Array<{
                            signature: string;
                            api_key: string;
                            cloud_name: string;
                            [key: string]: any;
                        }>
                    }
                }
            } catch {
                // Fall back to local signatures
            }
        }

        const local = await createLocalSignature(folder)
        if (local) {
            const { result: _result, ...signatureFields } = local
            return {
                result: true,
                signatures: fileNames.map(() => ({ ...signatureFields })),
            }
        }

        return { result: false, signatures: [] }
    },


    upload: async (
        formData: FormData,
        resourceType: CloudinaryResourceType,
        onProgress?: (percent: number) => void
    ): Promise<CloudinaryUploadResult> => {
        // Ưu tiên cloud_name do backend trả về trong signature, sau đó tới env,
        // cuối cùng là tách từ VITE_CLOUDINARY_URL.
        const cloudName = String(
            formData.get("cloud_name") || ENV_CLOUD_NAME || getCloudNameFromUrl()
        )

        if (!cloudName) {
            return { result: false, url: "", publicId: "", resourceType }
        }

        const response = await axios.post(
            `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
            formData,
            {
                onUploadProgress: (progressEvent) => {
                    if (onProgress && progressEvent.total) {
                        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total)
                        onProgress(percent)
                    }
                }
            }
        )

        return {
            result: response.status === 200,
            url: response.data?.secure_url ?? "",
            publicId: response.data?.public_id ?? "",
            resourceType,
        }
    }
}
