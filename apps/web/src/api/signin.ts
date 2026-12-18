import { get, post } from '@/utils/request'

/* sign in */
export function fetchSignInAPI<T>() {
  return post<T>({
    url: '/signin/sign',
  })
}

/* sign log */
export function fetchSignLogAPI<T>() {
  return get<T>({
    url: '/signin/signinLog',
  })
}
