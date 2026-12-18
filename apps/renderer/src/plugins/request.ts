export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()

  const request = $fetch.create({
    baseURL: config.public.model === 'mock' ? '/mock/api' : '/api'
  })

  return {
    provide: {
      request
    }
  }
})
